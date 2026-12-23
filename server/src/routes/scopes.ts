import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext, verifyPortalOtpToken } from '../utils/auth';
import { createRateLimiter } from '../utils/rateLimit';
import { allocateNextInvoiceNumber } from '../utils/workspace';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const scopeItemSchema = z.object({
    kind: z.enum(['DELIVERABLE', 'EXCLUSION', 'ASSUMPTION']).default('DELIVERABLE'),
    title: z.string().trim().min(1, 'Item title is required').max(200),
    description: z.string().trim().max(2000).optional().nullable(),
    milestone: z.string().trim().max(120).optional().nullable(),
    dueDate: z.string().optional().nullable(),
    cost: z.coerce.number().min(0).max(100000000).default(0),
});

const createScopeSchema = z.object({
    content: z.string().trim().min(1, 'Scope summary is required').max(20000),
    price: z.coerce.number().min(0).max(100000000).optional(),
    items: z.array(scopeItemSchema).max(100).optional(),
});

const changeRequestSchema = z.object({
    baseScopeId: z.string().optional().nullable(),
    title: z.string().trim().min(1, 'Title is required').max(180),
    description: z.string().trim().min(1, 'Description is required').max(4000),
    costImpact: z.coerce.number().min(-100000000).max(100000000).default(0),
    scheduleImpactDays: z.coerce.number().int().min(0).max(3650).default(0),
});

const clientSignSchema = z.object({
    approverName: z.string().trim().min(1, 'Approver name is required').max(120),
    approverEmail: z.string().email('Valid email is required').optional().or(z.literal('')),
    signatureText: z.string().trim().min(2, 'Type your full name as your e-signature').max(120),
});

const clientCrDecisionSchema = z.object({
    decision: z.enum(['APPROVE', 'REJECT']),
    approverName: z.string().trim().min(1, 'Approver name is required').max(120),
    approverEmail: z.string().email().optional().or(z.literal('')),
    signatureText: z.string().trim().min(2).max(120).optional(),
});

const clientRateLimit = createRateLimiter({ name: 'client-scope', max: 30, windowMs: 60 * 1000 });

const findAuthorizedProject = (projectId: string, ctx: ReturnType<typeof getTenantContext>) =>
    prisma.project.findFirst({
        where: {
            id: projectId,
            OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
        },
    });

export async function scopeRoutes(server: FastifyInstance) {
    // Create a new structured Scope v2 version
    server.post('/projects/:projectId/scopes', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const result = createScopeSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid scope input' });
        }

        const items = result.data.items || [];
        const itemsSum = items
            .filter((i) => i.kind === 'DELIVERABLE')
            .reduce((sum, i) => sum + Number(i.cost || 0), 0);
        const resolvedPrice = result.data.price !== undefined ? result.data.price : itemsSum;

        const scope = await prisma.$transaction(async (tx) => {
            const lastScope = await tx.scope.findFirst({
                where: { projectId },
                orderBy: { version: 'desc' },
            });
            const version = (lastScope?.version || 0) + 1;

            return tx.scope.create({
                data: {
                    projectId,
                    version,
                    content: result.data.content,
                    price: resolvedPrice,
                    isLocked: false,
                    items: items.length
                        ? {
                              create: items.map((item, idx) => ({
                                  kind: item.kind,
                                  title: item.title,
                                  description: item.description || null,
                                  milestone: item.milestone || null,
                                  dueDate: item.dueDate ? new Date(item.dueDate) : null,
                                  cost: item.kind === 'DELIVERABLE' ? item.cost : 0,
                                  sortOrder: idx,
                              })),
                          }
                        : undefined,
                },
                include: {
                    items: { orderBy: { sortOrder: 'asc' } },
                    approvals: { orderBy: { approvedAt: 'desc' } },
                },
            });
        });

        return scope;
    });

    // Add item to an unlocked scope baseline
    server.post('/projects/:projectId/scopes/:scopeId/items', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId, scopeId } = request.params as { projectId: string; scopeId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const scope = await prisma.scope.findFirst({
            where: { id: scopeId, projectId },
            include: { items: true },
        });
        if (!scope) return reply.code(404).send({ error: 'Scope not found' });
        if (scope.isLocked) {
            return reply.code(409).send({
                error: 'This scope baseline is locked. Create a Change Request instead of modifying a locked scope.',
            });
        }

        const parsed = scopeItemSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid scope item' });
        }

        const parsedDue = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
        const result = await prisma.$transaction(async (tx) => {
            const item = await tx.scopeItem.create({
                data: {
                    scopeId,
                    kind: parsed.data.kind,
                    title: parsed.data.title,
                    description: parsed.data.description || null,
                    milestone: parsed.data.milestone || null,
                    dueDate: parsedDue && !Number.isNaN(parsedDue.getTime()) ? parsedDue : null,
                    cost: parsed.data.kind === 'DELIVERABLE' ? parsed.data.cost : 0,
                    sortOrder: scope.items.length,
                },
            });

            if (parsed.data.kind === 'DELIVERABLE' && parsed.data.cost > 0) {
                const newTotal = Number(scope.price || 0) + Number(parsed.data.cost);
                await tx.scope.update({ where: { id: scopeId }, data: { price: newTotal } });
            }

            return item;
        });

        return result;
    });

    // Remove item from an unlocked scope
    server.delete('/projects/:projectId/scopes/:scopeId/items/:itemId', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId, scopeId, itemId } = request.params as { projectId: string; scopeId: string; itemId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const scope = await prisma.scope.findFirst({ where: { id: scopeId, projectId } });
        if (!scope) return reply.code(404).send({ error: 'Scope not found' });
        if (scope.isLocked) {
            return reply.code(409).send({ error: 'Cannot delete items from a locked scope baseline.' });
        }

        const item = await prisma.scopeItem.findFirst({ where: { id: itemId, scopeId } });
        if (!item) return reply.code(404).send({ error: 'Scope item not found' });

        await prisma.$transaction(async (tx) => {
            await tx.scopeItem.delete({ where: { id: itemId } });
            if (item.kind === 'DELIVERABLE' && Number(item.cost) > 0) {
                const updatedTotal = Math.max(0, Number(scope.price || 0) - Number(item.cost));
                await tx.scope.update({ where: { id: scopeId }, data: { price: updatedTotal } });
            }
        });

        return { success: true };
    });

    // Reject direct mutation of locked scopes
    server.patch('/projects/:projectId/scopes/:scopeId', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId, scopeId } = request.params as { projectId: string; scopeId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const existing = await prisma.scope.findFirst({ where: { id: scopeId, projectId } });
        if (!existing) return reply.code(404).send({ error: 'Scope not found' });

        if (existing.isLocked) {
            return reply.code(409).send({
                error: 'Locked scope versions are immutable. Create a new scope version or change request instead.',
            });
        }

        const result = createScopeSchema.partial().safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid scope input' });
        }

        return prisma.scope.update({
            where: { id: scopeId },
            data: {
                ...(result.data.content !== undefined ? { content: result.data.content } : {}),
                ...(result.data.price !== undefined ? { price: result.data.price } : {}),
            },
            include: {
                items: { orderBy: { sortOrder: 'asc' } },
                approvals: { orderBy: { approvedAt: 'desc' } },
            },
        });
    });

    // Lock a scope version (makes it an immutable baseline)
    server.patch('/projects/:projectId/scopes/:scopeId/lock', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId, scopeId } = request.params as { projectId: string; scopeId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const scope = await prisma.scope.findFirst({ where: { id: scopeId, projectId } });
        if (!scope) return reply.code(404).send({ error: 'Scope not found' });

        return prisma.scope.update({
            where: { id: scopeId },
            data: { isLocked: true },
            include: {
                items: { orderBy: { sortOrder: 'asc' } },
                approvals: { orderBy: { approvedAt: 'desc' } },
            },
        });
    });

    // Get all scope versions with items & approvals
    server.get('/projects/:projectId/scopes', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        return prisma.scope.findMany({
            where: { projectId },
            orderBy: { version: 'desc' },
            include: {
                items: { orderBy: { sortOrder: 'asc' } },
                approvals: { orderBy: { approvedAt: 'desc' } },
            },
        });
    });

    // List Change Requests for a project
    server.get('/projects/:projectId/change-requests', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        return prisma.scopeChangeRequest.findMany({
            where: { projectId },
            orderBy: { createdAt: 'desc' },
        });
    });

    // Create a Change Request (+$ / +days)
    server.post('/projects/:projectId/change-requests', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const parsed = changeRequestSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid change request' });
        }

        if (parsed.data.baseScopeId) {
            const baseScope = await prisma.scope.findFirst({
                where: { id: parsed.data.baseScopeId, projectId },
                select: { id: true },
            });
            if (!baseScope) return reply.code(400).send({ error: 'baseScopeId does not belong to this project.' });
        }

        const cr = await prisma.scopeChangeRequest.create({
            data: {
                projectId,
                baseScopeId: parsed.data.baseScopeId || null,
                title: parsed.data.title,
                description: parsed.data.description,
                costImpact: parsed.data.costImpact,
                scheduleImpactDays: parsed.data.scheduleImpactDays,
                status: 'PENDING',
                requestedBy: ctx.name,
            },
        });

        if (project.clientEmail) {
            sendProcessUpdateEmail({
                to: project.clientEmail,
                category: 'SCOPE',
                title: `Change Request Ready for Review: ${cr.title}`,
                description: `A scope change request has been posted for "${project.name}". Cost impact: ${Number(cr.costImpact).toFixed(2)}, Schedule impact: +${cr.scheduleImpactDays} day(s).`,
                projectName: project.name,
                metaDetails: [
                    { label: 'Change Request', value: cr.title },
                    { label: 'Cost Impact', value: String(Number(cr.costImpact).toFixed(2)) },
                    { label: 'Schedule Impact', value: `+${cr.scheduleImpactDays} days` },
                ],
                actionText: 'Review & Approve in Portal',
                actionUrl: `${getWebUrl()}/client/access/${project.clientAccessParam}`,
            }).catch(() => {});
        }

        return cr;
    });

    // Client E-Sign Approval of Scope Baseline (locks version & writes immutable ScopeApproval)
    server.post('/client/scopes/:scopeId/sign', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { scopeId } = request.params as { scopeId: string };
        const clientToken = request.headers['x-client-token'] as string;
        if (!clientToken) return reply.code(401).send({ error: 'Missing client access token' });

        const parsed = clientSignSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid e-signature details' });
        }

        const scope = await prisma.scope.findUnique({
            where: { id: scopeId },
            include: { project: { include: { user: { select: { email: true } } } } },
        });
        if (!scope || scope.project.clientAccessParam !== clientToken) {
            return reply.code(403).send({ error: 'Unauthorized' });
        }
        if (scope.project.clientTokenRevokedAt) {
            return reply.code(410).send({ error: 'This portal link has been revoked.' });
        }
        if (scope.project.clientTokenExpiresAt && scope.project.clientTokenExpiresAt < new Date()) {
            return reply.code(410).send({ error: 'This portal link has expired.' });
        }
        if (scope.project.clientRequireOtp && !verifyPortalOtpToken(request.headers['x-client-otp-token'] as string | undefined, scope.projectId)) {
            return reply.code(401).send({ error: 'Email OTP verification is required before signing.' });
        }

        const approval = await prisma.$transaction(async (tx) => {
            const locked = await tx.scope.updateMany({
                where: { id: scopeId, isLocked: false },
                data: { isLocked: true },
            });
            if (locked.count === 0) return null;
            return tx.scopeApproval.create({
                data: {
                    scopeId,
                    version: scope.version,
                    approverName: parsed.data.approverName,
                    approverEmail: parsed.data.approverEmail || null,
                    signatureText: parsed.data.signatureText,
                    ipAddress: request.ip,
                    userAgent: String(request.headers['user-agent'] || 'Unknown').slice(0, 300),
                },
            });
        });
        if (!approval) {
            return reply.code(409).send({ error: 'This scope version has already been signed and locked.' });
        }

        if (scope.project.user?.email) {
            sendProcessUpdateEmail({
                to: scope.project.user.email,
                category: 'SCOPE',
                title: `Scope v${scope.version} Signed & Locked by ${parsed.data.approverName}`,
                description: `${parsed.data.approverName} electronically signed scope version v${scope.version} for "${scope.project.name}". The baseline is now locked.`,
                projectName: scope.project.name,
                metaDetails: [
                    { label: 'Signed By', value: parsed.data.approverName },
                    { label: 'Signature', value: parsed.data.signatureText },
                    { label: 'Scope Version', value: `v${scope.version}` },
                ],
                actionText: 'Open Project Scope',
                actionUrl: `${getWebUrl()}/projects/${scope.projectId}`,
            }).catch(() => {});
        }

        return approval;
    });

    // Client Approves or Rejects Change Request (on APPROVE with costImpact > 0, auto-creates/appends DRAFT invoice)
    server.post('/client/change-requests/:id/decide', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { id } = request.params as { id: string };
        const clientToken = request.headers['x-client-token'] as string;
        if (!clientToken) return reply.code(401).send({ error: 'Missing client access token' });

        const parsed = clientCrDecisionSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid decision input' });
        }

        const cr = await prisma.scopeChangeRequest.findUnique({
            where: { id },
            include: { project: { include: { user: { select: { email: true } } } } },
        });
        if (!cr || cr.project.clientAccessParam !== clientToken) {
            return reply.code(403).send({ error: 'Unauthorized' });
        }
        if (cr.project.clientTokenRevokedAt) {
            return reply.code(410).send({ error: 'This portal link has been revoked.' });
        }
        if (cr.project.clientTokenExpiresAt && cr.project.clientTokenExpiresAt < new Date()) {
            return reply.code(410).send({ error: 'This portal link has expired.' });
        }
        if (cr.project.clientRequireOtp && !verifyPortalOtpToken(request.headers['x-client-otp-token'] as string | undefined, cr.projectId)) {
            return reply.code(401).send({ error: 'Email OTP verification is required before deciding change requests.' });
        }
        if (cr.status !== 'PENDING') {
            return reply.code(409).send({ error: `This change request has already been ${cr.status.toLowerCase()}.` });
        }

        const result = await prisma.$transaction(async (tx) => {
            // Atomically claim PENDING status to prevent double-billing race conditions
            const claimed = await tx.scopeChangeRequest.updateMany({
                where: { id, status: 'PENDING' },
                data: {
                    status: parsed.data.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
                    approverName: parsed.data.approverName,
                    approverEmail: parsed.data.approverEmail || null,
                    signatureText: parsed.data.signatureText || parsed.data.approverName,
                    decidedAt: new Date(),
                },
            });
            if (claimed.count === 0) return null;

            let linkedInvoiceId: string | null = null;
            const delta = Number(cr.costImpact || 0);

            if (parsed.data.decision === 'APPROVE' && delta > 0) {
                const companyKey = cr.project.companyName || `ws-${cr.project.userId}`;
                const allocated = await allocateNextInvoiceNumber(tx, companyKey);
                const existingDraft = await tx.invoice.findFirst({
                    where: { projectId: cr.projectId, status: 'DRAFT', currency: allocated.currency },
                    orderBy: { createdAt: 'desc' },
                });

                if (existingDraft) {
                    const updatedInv = await tx.invoice.update({
                        where: { id: existingDraft.id },
                        data: { amount: { increment: delta } },
                    });
                    linkedInvoiceId = updatedInv.id;
                } else {
                    const createdInv = await tx.invoice.create({
                        data: {
                            projectId: cr.projectId,
                            invoiceNumber: allocated.invoiceNumber,
                            currency: allocated.currency,
                            taxLabel: allocated.taxLabel,
                            taxRate: allocated.taxRate,
                            amount: delta,
                            status: 'DRAFT',
                        },
                    });
                    linkedInvoiceId = createdInv.id;
                }
            }

            return tx.scopeChangeRequest.update({
                where: { id },
                data: { invoiceId: linkedInvoiceId },
            });
        });
        if (!result) {
            return reply.code(409).send({ error: 'This change request has already been decided.' });
        }

        if (cr.project.user?.email) {
            sendProcessUpdateEmail({
                to: cr.project.user.email,
                category: 'SCOPE',
                title: `Change Request ${result.status}: ${cr.title}`,
                description: `${parsed.data.approverName} marked "${cr.title}" as ${result.status} for "${cr.project.name}".${result.invoiceId ? ' The cost impact was automatically added to your project draft invoice.' : ''}`,
                projectName: cr.project.name,
                metaDetails: [
                    { label: 'Decision', value: result.status },
                    { label: 'Cost Impact', value: String(Number(cr.costImpact).toFixed(2)) },
                    { label: 'Schedule Impact', value: `+${cr.scheduleImpactDays} days` },
                ],
                actionText: 'Open Project',
                actionUrl: `${getWebUrl()}/projects/${cr.projectId}`,
            }).catch(() => {});
        }

        return result;
    });
}
