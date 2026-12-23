import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext, hashOtp, signPortalOtpToken, timingSafeEqualHex, verifyPortalOtpToken } from '../utils/auth';
import { createRateLimiter } from '../utils/rateLimit';
import { allocateNextInvoiceNumber, getOrCreateWorkspaceSetting } from '../utils/workspace';
import { sendOtpEmail, sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const ALLOWED_DELIVERABLE_MIMES = new Set([
    'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'video/mp4', 'application/zip', 'application/x-zip-compressed',
]);

const createDeliverableSchema = z.object({
    projectId: z.string().min(1, 'projectId is required'),
    fileUrl: z
        .string()
        .url('Please provide a valid URL')
        .refine((u) => /^https?:\/\//i.test(u), 'Only http(s) URLs are allowed'),
    mimeType: z.string().max(100).refine((m) => ALLOWED_DELIVERABLE_MIMES.has(m.toLowerCase()), 'Unsupported file MIME type').optional().nullable(),
    fileSize: z.coerce.number().int().positive().max(50 * 1024 * 1024, 'File size exceeds 50 MB limit').optional().nullable(),
    storageKey: z.string().max(400).optional().nullable(),
    notes: z.string().max(4000).optional().nullable(),
});

const approvalSchema = z.object({
    action: z.enum(['APPROVE', 'REQUEST_CHANGES']),
    comments: z.string().trim().max(4000).optional(),
    approverName: z.string().trim().max(120).optional(),
});

const verifyPortalOtpSchema = z.object({
    otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});

const clientRateLimit = createRateLimiter({ name: 'client-portal', max: 60, windowMs: 60 * 1000 });
const otpRateLimit = createRateLimiter({ name: 'client-otp', max: 8, windowMs: 15 * 60 * 1000 });

const tenantProjectWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
});

export async function deliverableRoutes(server: FastifyInstance) {
    // Agency uploads deliverable link or presigned S3/R2 file
    server.post('/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const result = createDeliverableSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid deliverable payload' });
        }

        const { projectId, fileUrl, mimeType, fileSize, storageKey, notes } = result.data;
        const ctx = getTenantContext((request as any).user);

        const project = await prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        return prisma.$transaction(async (tx) => {
            const lastDeliverable = await tx.deliverable.findFirst({
                where: { projectId },
                orderBy: { version: 'desc' },
            });
            const version = (lastDeliverable?.version || 0) + 1;

            return tx.deliverable.create({
                data: {
                    projectId,
                    version,
                    fileUrl,
                    mimeType: mimeType || null,
                    fileSize: fileSize || null,
                    storageKey: storageKey || null,
                    notes: notes || null,
                },
                include: {
                    approvals: true,
                    project: { select: { id: true, name: true, clientEmail: true, status: true } },
                },
            });
        });
    });

    // POST /projects/:projectId/deliverables alias
    server.post('/projects/:projectId/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const body = (request.body as any) || {};
        const result = createDeliverableSchema.safeParse({
            projectId,
            fileUrl: body.fileUrl,
            mimeType: body.mimeType,
            fileSize: body.fileSize,
            storageKey: body.storageKey,
            notes: body.notes,
        });
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid deliverable payload' });
        }

        const ctx = getTenantContext((request as any).user);
        const project = await prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        return prisma.$transaction(async (tx) => {
            const lastDeliverable = await tx.deliverable.findFirst({
                where: { projectId },
                orderBy: { version: 'desc' },
            });
            const version = (lastDeliverable?.version || 0) + 1;

            return tx.deliverable.create({
                data: {
                    projectId,
                    version,
                    fileUrl: result.data.fileUrl,
                    mimeType: result.data.mimeType || null,
                    fileSize: result.data.fileSize || null,
                    storageKey: result.data.storageKey || null,
                    notes: result.data.notes || null,
                },
                include: {
                    approvals: true,
                    project: { select: { id: true, name: true, clientEmail: true, status: true } },
                },
            });
        });
    });

    // GET all deliverables for the caller's workspace
    server.get('/deliverables', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        return prisma.deliverable.findMany({
            where: { project: tenantProjectWhere(ctx) },
            orderBy: { createdAt: 'desc' },
            include: {
                approvals: { orderBy: { createdAt: 'desc' } },
                project: {
                    select: {
                        id: true,
                        name: true,
                        clientEmail: true,
                        clientAccessParam: true,
                        status: true,
                    },
                },
            },
        });
    });

    // DELETE deliverable
    server.delete('/deliverables/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const { id } = request.params as { id: string };
        const ctx = getTenantContext((request as any).user);

        const deliverable = await prisma.deliverable.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
            select: { id: true },
        });
        if (!deliverable) return reply.code(404).send({ error: 'Deliverable not found' });

        await prisma.$transaction([
            prisma.approvalAuditLog.deleteMany({ where: { deliverableId: id } }),
            prisma.deliverable.delete({ where: { id } }),
        ]);

        return { success: true };
    });

    // Request Client Portal Email OTP (for sensitive projects with clientRequireOtp = true)
    server.post('/client/access/:token/request-otp', { preHandler: [otpRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        const project = await prisma.project.findUnique({
            where: { clientAccessParam: token },
            select: {
                id: true,
                name: true,
                clientEmail: true,
                clientTokenRevokedAt: true,
                clientTokenExpiresAt: true,
            },
        });
        if (!project) return reply.code(404).send({ error: 'Invalid portal link' });
        if (project.clientTokenRevokedAt) return reply.code(410).send({ error: 'This portal link has been revoked.' });
        if (project.clientTokenExpiresAt && project.clientTokenExpiresAt < new Date()) {
            return reply.code(410).send({ error: 'This portal link has expired.' });
        }
        if (!project.clientEmail) {
            return reply.code(400).send({ error: 'No client email is configured on this project. Contact the agency.' });
        }

        const key = `portal:${project.id}`;
        const otp = crypto.randomInt(100000, 1000000).toString();
        const hashed = hashOtp('portal', project.id, otp);
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await prisma.otpVerification.deleteMany({ where: { email: key } });
        await prisma.otpVerification.create({ data: { email: key, otp: hashed, expiresAt } });

        const delivery = await sendOtpEmail(project.clientEmail, otp, `Access ${project.name} Client Portal`);
        if (!delivery.success) {
            return reply.code(502).send({ error: 'Unable to send verification code right now.' });
        }

        const [local, domain] = project.clientEmail.split('@');
        const maskedEmail = `${local.slice(0, 2)}***@${domain}`;
        return {
            success: true,
            maskedEmail,
        };
    });

    // Verify Client Portal Email OTP → returns short-lived 2h portal session JWT
    server.post('/client/access/:token/verify-otp', { preHandler: [otpRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        const parsed = verifyPortalOtpSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Enter the 6-digit verification code' });
        }

        const project = await prisma.project.findUnique({
            where: { clientAccessParam: token },
            select: { id: true, clientTokenRevokedAt: true, clientTokenExpiresAt: true },
        });
        if (!project) return reply.code(404).send({ error: 'Invalid portal link' });
        if (project.clientTokenRevokedAt) return reply.code(410).send({ error: 'This portal link has been revoked.' });
        if (project.clientTokenExpiresAt && project.clientTokenExpiresAt < new Date()) {
            return reply.code(410).send({ error: 'This portal link has expired.' });
        }

        const key = `portal:${project.id}`;
        const record = await prisma.otpVerification.findFirst({ where: { email: key }, orderBy: { createdAt: 'desc' } });
        if (!record || record.expiresAt < new Date()) {
            return reply.code(400).send({ error: 'Verification code expired. Please request a new one.' });
        }

        const expected = hashOtp('portal', project.id, parsed.data.otp);
        if (!timingSafeEqualHex(record.otp, expected)) {
            return reply.code(400).send({ error: 'Invalid verification code.' });
        }

        await prisma.otpVerification.deleteMany({ where: { email: key } });
        const otpSessionToken = signPortalOtpToken(project.id);
        return { success: true, otpSessionToken };
    });

    // Branded Public Client Portal View (enforces revocation, expiry, and optional OTP gate)
    server.get('/client/access/:token', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        if (!token || token.length < 8) {
            return reply.code(404).send({ error: 'Invalid or expired project link' });
        }

        const meta = await prisma.project.findUnique({
            where: { clientAccessParam: token },
            select: {
                id: true,
                name: true,
                companyName: true,
                userId: true,
                status: true,
                clientTokenRevokedAt: true,
                clientTokenExpiresAt: true,
                clientRequireOtp: true,
                clientEmail: true,
            },
        });
        if (!meta) return reply.code(404).send({ error: 'Invalid or expired project link' });
        if (meta.clientTokenRevokedAt) {
            return reply.code(410).send({ error: 'This client portal link has been revoked by the agency.' });
        }
        if (meta.clientTokenExpiresAt && meta.clientTokenExpiresAt < new Date()) {
            return reply.code(410).send({ error: 'This client portal link has expired. Ask the agency for a new link.' });
        }

        const tenantKey = meta.companyName || `ws-${meta.userId}`;
        const ws = await getOrCreateWorkspaceSetting(tenantKey, tenantKey);
        const branding = {
            displayName: ws.displayName || meta.companyName || 'Agency Workspace',
            logoUrl: ws.logoUrl || null,
            brandColor: ws.brandColor || '#2563EB',
            currency: ws.currency || 'USD',
            taxLabel: ws.taxLabel || 'Tax',
            taxRate: Number(ws.taxRate || 0),
        };

        if (meta.clientRequireOtp) {
            const otpHeader = request.headers['x-client-otp-token'] as string | undefined;
            if (!verifyPortalOtpToken(otpHeader, meta.id)) {
                const maskedEmail = meta.clientEmail
                    ? `${meta.clientEmail.split('@')[0].slice(0, 2)}***@${meta.clientEmail.split('@')[1]}`
                    : null;
                return {
                    requiresOtp: true,
                    projectName: meta.name,
                    maskedEmail,
                    branding,
                };
            }
        }

        const project = await prisma.project.findUnique({
            where: { id: meta.id },
            select: {
                id: true,
                name: true,
                status: true,
                updatedAt: true,
                clientTokenExpiresAt: true,
                scopes: {
                    orderBy: { version: 'desc' },
                    select: {
                        id: true,
                        version: true,
                        content: true,
                        price: true,
                        isLocked: true,
                        createdAt: true,
                        items: {
                            orderBy: { sortOrder: 'asc' },
                            select: {
                                id: true,
                                kind: true,
                                title: true,
                                description: true,
                                milestone: true,
                                dueDate: true,
                                cost: true,
                            },
                        },
                        approvals: {
                            orderBy: { approvedAt: 'desc' },
                            select: {
                                id: true,
                                version: true,
                                approverName: true,
                                signatureText: true,
                                approvedAt: true,
                            },
                        },
                    },
                },
                changeRequests: {
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        costImpact: true,
                        scheduleImpactDays: true,
                        status: true,
                        requestedBy: true,
                        approverName: true,
                        decidedAt: true,
                        createdAt: true,
                    },
                },
                invoices: {
                    where: { status: { not: 'DRAFT' } },
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        invoiceNumber: true,
                        currency: true,
                        taxLabel: true,
                        taxRate: true,
                        amount: true,
                        status: true,
                        dueDate: true,
                        paidAt: true,
                        stripePaymentLink: true,
                        createdAt: true,
                        payments: {
                            where: { status: 'COMPLETED' },
                            select: { amount: true, createdAt: true },
                        },
                    },
                },
                deliverables: {
                    orderBy: { version: 'desc' },
                    select: {
                        id: true,
                        version: true,
                        fileUrl: true,
                        mimeType: true,
                        fileSize: true,
                        notes: true,
                        createdAt: true,
                        approvals: {
                            orderBy: { createdAt: 'desc' },
                            select: {
                                id: true,
                                action: true,
                                comments: true,
                                performedBy: true,
                                createdAt: true,
                            },
                        },
                    },
                },
            },
        });

        return { ...project, requiresOtp: false, branding };
    });

    // Client approval or revision request on a deliverable
    server.post('/client/deliverables/:id/approve', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { id } = request.params as { id: string };
        const clientToken = request.headers['x-client-token'] as string;
        if (!clientToken) return reply.code(401).send({ error: 'Missing client access token' });

        const parsed = approvalSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid approval input' });
        }

        const deliverable = await prisma.deliverable.findUnique({
            where: { id },
            include: {
                approvals: { orderBy: { createdAt: 'desc' } },
                project: { include: { user: { select: { email: true } } } },
            },
        });

        if (!deliverable || deliverable.project.clientAccessParam !== clientToken) {
            return reply.code(403).send({ error: 'Unauthorized' });
        }
        if (deliverable.project.clientTokenRevokedAt) {
            return reply.code(410).send({ error: 'This portal link has been revoked.' });
        }
        if (deliverable.project.clientTokenExpiresAt && deliverable.project.clientTokenExpiresAt < new Date()) {
            return reply.code(410).send({ error: 'This portal link has expired.' });
        }
        if (deliverable.project.clientRequireOtp && !verifyPortalOtpToken(request.headers['x-client-otp-token'] as string | undefined, deliverable.projectId)) {
            return reply.code(401).send({ error: 'Email OTP verification is required before approving deliverables.' });
        }

        const { action, comments, approverName } = parsed.data;
        const alreadyApproved = deliverable.approvals.some((a) => a.action === 'APPROVE');
        if (alreadyApproved) {
            return reply.code(409).send({ error: 'This deliverable version has already been approved.' });
        }

        const approval = await prisma.$transaction(async (tx) => {
            const log = await tx.approvalAuditLog.create({
                data: {
                    deliverableId: id,
                    action,
                    comments: comments || null,
                    performedBy: approverName ? `CLIENT (${approverName})` : 'CLIENT',
                    ipAddress: request.ip,
                    userAgent: String(request.headers['user-agent'] || 'Unknown').slice(0, 300),
                },
            });

            if (action === 'APPROVE' && !alreadyApproved) {
                const latestScope = await tx.scope.findFirst({
                    where: { projectId: deliverable.projectId },
                    orderBy: { version: 'desc' },
                });
                const existingDraft = await tx.invoice.findFirst({
                    where: { projectId: deliverable.projectId, status: 'DRAFT' },
                });
                if (!existingDraft && latestScope && Number(latestScope.price) > 0) {
                    const companyKey = deliverable.project.companyName || `ws-${deliverable.project.userId}`;
                    const allocated = await allocateNextInvoiceNumber(tx, companyKey);
                    await tx.invoice.create({
                        data: {
                            projectId: deliverable.projectId,
                            invoiceNumber: allocated.invoiceNumber,
                            currency: allocated.currency,
                            taxLabel: allocated.taxLabel,
                            taxRate: allocated.taxRate,
                            amount: latestScope.price,
                            status: 'DRAFT',
                        },
                    });
                }
            }

            return log;
        });

        if (deliverable.project?.user?.email) {
            sendProcessUpdateEmail({
                to: deliverable.project.user.email,
                category: 'APPROVAL',
                title: action === 'APPROVE'
                    ? `Client Approved Deliverable v${deliverable.version}`
                    : `Revision Requested: Deliverable v${deliverable.version}`,
                description: action === 'APPROVE'
                    ? `A client approved deliverable v${deliverable.version} for "${deliverable.project.name}".`
                    : `A client requested revisions on deliverable v${deliverable.version} for "${deliverable.project.name}".`,
                projectName: deliverable.project.name,
                metaDetails: [
                    { label: 'Decision', value: action },
                    { label: 'Deliverable', value: `Version ${deliverable.version}` },
                    { label: 'Feedback', value: comments || 'None provided' },
                ],
                actionText: 'Open Project',
                actionUrl: `${getWebUrl()}/projects/${deliverable.projectId}`,
            }).catch((err) => console.error('[Approval Notification Error]', err));
        }

        return approval;
    });

    server.post('/client/invoices/:id/pay', { preHandler: [clientRateLimit] }, async (_request, reply) => {
        return reply.code(501).send({
            error: 'Online payment processing is not enabled on this workspace. Please pay using the invoice payment link or contact the agency directly.',
        });
    });
}
