import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { createRateLimiter } from '../utils/rateLimit';
import { allocateNextInvoiceNumber, getOrCreateWorkspaceSetting } from '../utils/workspace';
import { dispatchWorkspaceWebhook } from '../utils/webhooks';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const deliverableItemSchema = z.object({
    title: z.string().trim().min(1).max(200),
    cost: z.coerce.number().min(0).default(0),
});

const createProposalSchema = z.object({
    leadId: z.string().optional().nullable(),
    title: z.string().trim().min(1, 'Proposal title is required').max(180),
    clientName: z.string().trim().min(1, 'Client name is required').max(120),
    clientEmail: z.string().email('Valid client email is required'),
    summary: z.string().trim().min(1, 'Proposal summary is required').max(10000),
    deliverables: z.array(deliverableItemSchema).max(50).optional(),
    exclusions: z.array(z.string().trim().min(1).max(300)).max(50).optional(),
    totalAmount: z.coerce.number().min(0).max(100000000).optional(),
    depositPercent: z.coerce.number().int().min(0).max(100).default(50),
});

const updateProposalSchema = createProposalSchema.partial().extend({
    status: z.enum(['DRAFT', 'SENT']).optional(),
});

const acceptProposalSchema = z.object({
    approverName: z.string().trim().min(1, 'Your full name is required').max(120),
    approverEmail: z.string().email().optional().or(z.literal('')),
    signatureText: z.string().trim().min(2, 'Type your full name as your e-signature').max(120),
});

const publicRateLimit = createRateLimiter({ name: 'public-proposal', max: 40, windowMs: 60 * 1000 });

const safeParseJson = <T,>(raw: string, fallback: T): T => {
    try {
        return JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
};

export async function proposalRoutes(server: FastifyInstance) {
    // List workspace proposals
    server.get('/proposals', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const rows = await prisma.proposal.findMany({
            where: { companyName: ctx.tenantKey },
            orderBy: { createdAt: 'desc' },
        });
        return rows.map((p) => ({
            ...p,
            totalAmount: Number(p.totalAmount || 0),
            deliverables: safeParseJson<Array<{ title: string; cost: number }>>(p.deliverablesJson, []),
            exclusions: safeParseJson<string[]>(p.exclusionsJson, []),
        }));
    });

    // Create proposal (optionally linked to a CRM Lead)
    server.post('/proposals', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const parsed = createProposalSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid proposal data' });
        }

        if (parsed.data.leadId) {
            const lead = await prisma.lead.findFirst({
                where: {
                    id: parsed.data.leadId,
                    OR: [{ companyName: ctx.tenantKey }, { ownerId: ctx.userId }],
                },
                select: { id: true },
            });
            if (!lead) return reply.code(404).send({ error: 'Lead not found in your workspace' });
        }

        const ws = await getOrCreateWorkspaceSetting(ctx.tenantKey, ctx.tenantKey);
        const deliverables = parsed.data.deliverables || [];
        const exclusions = parsed.data.exclusions || [];
        const sumDeliv = deliverables.reduce((s, d) => s + Number(d.cost || 0), 0);
        const totalAmount = parsed.data.totalAmount !== undefined ? parsed.data.totalAmount : sumDeliv;

        const proposal = await prisma.proposal.create({
            data: {
                companyName: ctx.tenantKey,
                leadId: parsed.data.leadId || null,
                title: parsed.data.title,
                clientName: parsed.data.clientName,
                clientEmail: parsed.data.clientEmail.toLowerCase().trim(),
                summary: parsed.data.summary,
                deliverablesJson: JSON.stringify(deliverables),
                exclusionsJson: JSON.stringify(exclusions),
                totalAmount,
                depositPercent: parsed.data.depositPercent,
                currency: ws.currency || 'USD',
                status: 'DRAFT',
            },
        });

        return {
            ...proposal,
            totalAmount: Number(proposal.totalAmount || 0),
            deliverables,
            exclusions,
        };
    });

    // Update or send proposal to client
    server.patch('/proposals/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const parsed = updateProposalSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid proposal update' });
        }

        const existing = await prisma.proposal.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!existing) return reply.code(404).send({ error: 'Proposal not found' });
        if (existing.status === 'ACCEPTED') {
            return reply.code(409).send({ error: 'Accepted proposals are immutable.' });
        }

        const updated = await prisma.proposal.update({
            where: { id },
            data: {
                ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
                ...(parsed.data.clientName !== undefined ? { clientName: parsed.data.clientName } : {}),
                ...(parsed.data.clientEmail !== undefined ? { clientEmail: parsed.data.clientEmail.toLowerCase().trim() } : {}),
                ...(parsed.data.summary !== undefined ? { summary: parsed.data.summary } : {}),
                ...(parsed.data.deliverables !== undefined ? { deliverablesJson: JSON.stringify(parsed.data.deliverables) } : {}),
                ...(parsed.data.exclusions !== undefined ? { exclusionsJson: JSON.stringify(parsed.data.exclusions) } : {}),
                ...(parsed.data.totalAmount !== undefined ? { totalAmount: parsed.data.totalAmount } : {}),
                ...(parsed.data.depositPercent !== undefined ? { depositPercent: parsed.data.depositPercent } : {}),
                ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
            },
        });

        if (parsed.data.status === 'SENT') {
            sendProcessUpdateEmail({
                to: updated.clientEmail,
                category: 'SCOPE',
                title: `Proposal Ready for Signature: ${updated.title}`,
                description: `Hi ${updated.clientName}, please review and electronically sign the proposal "${updated.title}" to kick off your project.`,
                metaDetails: [
                    { label: 'Total Amount', value: `${updated.currency} ${Number(updated.totalAmount).toFixed(2)}` },
                    { label: 'Deposit Required', value: `${updated.depositPercent}%` },
                ],
                actionText: 'Review & Sign Proposal',
                actionUrl: `${getWebUrl()}/proposal/${updated.accessToken}`,
            }).catch(() => {});

            if (existing.leadId) {
                prisma.lead.updateMany({
                    where: { id: existing.leadId, companyName: ctx.tenantKey, status: { in: ['NEW', 'DISCUSSION'] } },
                    data: { status: 'PROPOSAL' },
                }).catch(() => {});
            }
        }

        return {
            ...updated,
            totalAmount: Number(updated.totalAmount || 0),
            deliverables: safeParseJson<Array<{ title: string; cost: number }>>(updated.deliverablesJson, []),
            exclusions: safeParseJson<string[]>(updated.exclusionsJson, []),
        };
    });

    // Delete proposal (block deleting signed proposals)
    server.delete('/proposals/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const existing = await prisma.proposal.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!existing) return reply.code(404).send({ error: 'Proposal not found' });
        if (existing.status === 'ACCEPTED') {
            return reply.code(409).send({ error: 'Signed proposals cannot be deleted.' });
        }
        await prisma.proposal.delete({ where: { id } });
        return { success: true };
    });

    // Public read proposal by token
    server.get('/public/proposals/:token', { preHandler: [publicRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        const proposal = await prisma.proposal.findUnique({ where: { accessToken: token } });
        if (!proposal) return reply.code(404).send({ error: 'Proposal not found or link expired.' });

        const ws = await getOrCreateWorkspaceSetting(proposal.companyName, proposal.companyName);
        let clientPortalUrl: string | null = null;
        if (proposal.status === 'ACCEPTED' && proposal.projectId) {
            const proj = await prisma.project.findUnique({
                where: { id: proposal.projectId },
                select: { clientAccessParam: true, clientTokenRevokedAt: true, clientTokenExpiresAt: true },
            });
            if (proj && !proj.clientTokenRevokedAt && (!proj.clientTokenExpiresAt || proj.clientTokenExpiresAt > new Date())) {
                clientPortalUrl = `${getWebUrl()}/client/access/${proj.clientAccessParam}`;
            }
        }
        return {
            id: proposal.id,
            title: proposal.title,
            clientName: proposal.clientName,
            summary: proposal.summary,
            deliverables: safeParseJson<Array<{ title: string; cost: number }>>(proposal.deliverablesJson, []),
            exclusions: safeParseJson<string[]>(proposal.exclusionsJson, []),
            totalAmount: Number(proposal.totalAmount || 0),
            depositPercent: proposal.depositPercent,
            currency: proposal.currency || ws.currency || 'USD',
            status: proposal.status,
            approverName: proposal.approverName,
            signatureText: proposal.signatureText,
            signedAt: proposal.signedAt,
            clientPortalUrl,
            branding: {
                displayName: ws.displayName || proposal.companyName,
                logoUrl: ws.logoUrl || null,
                brandColor: ws.brandColor || '#2563EB',
            },
        };
    });

    // Client Accepts & E-Signs Proposal → Atomically creates Project + Locked Scope v1 + Deposit Invoice!
    server.post('/public/proposals/:token/accept', { preHandler: [publicRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        const parsed = acceptProposalSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid signature' });
        }

        const proposal = await prisma.proposal.findUnique({ where: { accessToken: token } });
        if (!proposal) return reply.code(404).send({ error: 'Proposal not found' });
        if (proposal.status !== 'SENT') {
            return reply.code(409).send({
                error: proposal.status === 'ACCEPTED'
                    ? 'This proposal has already been accepted and signed.'
                    : proposal.status === 'DRAFT'
                    ? 'This proposal has not been sent by the agency yet.'
                    : 'This proposal is no longer open for signature.',
            });
        }

        // Resolve workspace owner to assign project ownership
        const owner = await prisma.user.findFirst({
            where: { companyName: proposal.companyName, role: { in: ['OWNER', 'ADMIN'] } },
            select: { id: true, email: true },
        });
        if (!owner) {
            return reply.code(500).send({ error: 'Workspace owner account not found.' });
        }

        const deliverables = safeParseJson<Array<{ title: string; cost: number }>>(proposal.deliverablesJson, []);
        const exclusions = safeParseJson<string[]>(proposal.exclusionsJson, []);
        const totalAmt = Number(proposal.totalAmount || 0);
        const depositAmt = Number(((totalAmt * proposal.depositPercent) / 100).toFixed(2));

        const created = await prisma.$transaction(async (tx) => {
            // Atomically claim SENT status to eliminate double-accept race conditions
            const claimed = await tx.proposal.updateMany({
                where: { id: proposal.id, status: 'SENT' },
                data: {
                    status: 'ACCEPTED',
                    approverName: parsed.data.approverName,
                    approverEmail: parsed.data.approverEmail || proposal.clientEmail,
                    signatureText: parsed.data.signatureText,
                    signedAt: new Date(),
                },
            });
            if (claimed.count === 0) return null;

            const project = await tx.project.create({
                data: {
                    name: proposal.title,
                    clientEmail: proposal.clientEmail,
                    userId: owner.id,
                    companyName: proposal.companyName,
                    status: 'ACTIVE',
                },
            });

            const scope = await tx.scope.create({
                data: {
                    projectId: project.id,
                    version: 1,
                    content: proposal.summary,
                    price: totalAmt,
                    isLocked: true,
                    items: {
                        create: [
                            ...deliverables.map((d, idx) => ({
                                kind: 'DELIVERABLE',
                                title: d.title,
                                cost: Number(d.cost || 0),
                                sortOrder: idx,
                            })),
                            ...exclusions.map((ex, idx) => ({
                                kind: 'EXCLUSION',
                                title: ex,
                                cost: 0,
                                sortOrder: deliverables.length + idx,
                            })),
                        ],
                    },
                },
            });

            await tx.scopeApproval.create({
                data: {
                    scopeId: scope.id,
                    version: 1,
                    approverName: parsed.data.approverName,
                    approverEmail: parsed.data.approverEmail || proposal.clientEmail,
                    signatureText: parsed.data.signatureText,
                    ipAddress: request.ip,
                    userAgent: String(request.headers['user-agent'] || 'Unknown').slice(0, 300),
                },
            });

            let invoiceId: string | null = null;
            if (depositAmt > 0) {
                const allocated = await allocateNextInvoiceNumber(tx, proposal.companyName);
                const invoice = await tx.invoice.create({
                    data: {
                        projectId: project.id,
                        invoiceNumber: allocated.invoiceNumber,
                        currency: proposal.currency || allocated.currency,
                        taxLabel: allocated.taxLabel,
                        taxRate: allocated.taxRate,
                        amount: depositAmt,
                        status: 'DRAFT',
                    },
                });
                invoiceId = invoice.id;
            }

            if (proposal.leadId) {
                await tx.lead.updateMany({
                    where: { id: proposal.leadId, companyName: proposal.companyName },
                    data: { status: 'WON' },
                });
            }

            const updatedProposal = await tx.proposal.update({
                where: { id: proposal.id },
                data: {
                    projectId: project.id,
                    scopeId: scope.id,
                    invoiceId,
                },
            });

            return { proposal: updatedProposal, project, scope, invoiceId };
        });

        if (!created) {
            return reply.code(409).send({ error: 'This proposal has already been accepted or closed.' });
        }

        sendProcessUpdateEmail({
            to: owner.email,
            category: 'SCOPE',
            title: `Proposal Signed: ${proposal.title} → Project Created`,
            description: `${parsed.data.approverName} accepted and signed "${proposal.title}". Scope v1 is locked, the project is live, and the ${proposal.depositPercent}% deposit draft invoice has been generated.`,
            projectName: created.project.name,
            actionText: 'Open New Project',
            actionUrl: `${getWebUrl()}/projects/${created.project.id}`,
        }).catch(() => {});

        dispatchWorkspaceWebhook(proposal.companyName, 'proposal.accepted', {
            proposalId: proposal.id,
            title: proposal.title,
            projectId: created.project.id,
            totalAmount: totalAmt,
            depositAmount: depositAmt,
        }).catch(() => {});

        return {
            success: true,
            status: 'ACCEPTED',
            clientPortalUrl: `${getWebUrl()}/client/access/${created.project.clientAccessParam}`,
            message: 'Proposal signed! Your project and locked scope baseline have been created.',
        };
    });

    // Client declines proposal
    server.post('/public/proposals/:token/decline', { preHandler: [publicRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        const proposal = await prisma.proposal.findUnique({ where: { accessToken: token } });
        if (!proposal) return reply.code(404).send({ error: 'Proposal not found' });
        const updated = await prisma.proposal.updateMany({
            where: { id: proposal.id, status: 'SENT' },
            data: { status: 'DECLINED' },
        });
        if (updated.count === 0) {
            return reply.code(409).send({ error: 'Only open sent proposals can be declined.' });
        }
        return { success: true, status: 'DECLINED' };
    });
}
