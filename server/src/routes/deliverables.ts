import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { createRateLimiter } from '../utils/rateLimit';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const createDeliverableSchema = z.object({
    projectId: z.string().min(1, 'projectId is required'),
    fileUrl: z
        .string()
        .url('Please provide a valid URL')
        .refine((u) => /^https?:\/\//i.test(u), 'Only http(s) URLs are allowed'),
    notes: z.string().max(4000).optional().nullable(),
});

const approvalSchema = z.object({
    action: z.enum(['APPROVE', 'REQUEST_CHANGES']),
    comments: z.string().trim().max(4000).optional(),
    approverName: z.string().trim().max(120).optional(),
});

const clientRateLimit = createRateLimiter({ name: 'client-portal', max: 60, windowMs: 60 * 1000 });

const tenantProjectWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [
        { companyName: ctx.tenantKey },
        { userId: ctx.userId },
    ],
});

export async function deliverableRoutes(server: FastifyInstance) {
    // Agency uploads deliverable link
    server.post('/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const result = createDeliverableSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid deliverable payload' });
        }

        const { projectId, fileUrl, notes } = result.data;
        const ctx = getTenantContext((request as any).user);

        const project = await prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const deliverable = await prisma.$transaction(async (tx) => {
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
                    notes: notes || null,
                },
                include: {
                    approvals: true,
                    project: { select: { id: true, name: true, clientEmail: true, status: true } },
                },
            });
        });

        return deliverable;
    });

    // POST /projects/:projectId/deliverables alias
    server.post('/projects/:projectId/deliverables', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const body = (request.body as any) || {};
        const result = createDeliverableSchema.safeParse({
            projectId,
            fileUrl: body.fileUrl,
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

        const deliverable = await prisma.$transaction(async (tx) => {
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
                    notes: result.data.notes || null,
                },
                include: {
                    approvals: true,
                    project: { select: { id: true, name: true, clientEmail: true, status: true } },
                },
            });
        });

        return deliverable;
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

    // DELETE deliverable (tenant verified, transactional)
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

    // Public client portal view (strict projection — never leaks internal IDs, companyName, or token)
    server.get('/client/access/:token', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { token } = request.params as { token: string };
        if (!token || token.length < 8) {
            return reply.code(404).send({ error: 'Invalid or expired project link' });
        }

        const project = await prisma.project.findUnique({
            where: { clientAccessParam: token },
            select: {
                id: true,
                name: true,
                status: true,
                updatedAt: true,
                scopes: {
                    orderBy: { version: 'desc' },
                    select: {
                        id: true,
                        version: true,
                        content: true,
                        price: true,
                        isLocked: true,
                        createdAt: true,
                    },
                },
                invoices: {
                    where: { status: { not: 'DRAFT' } }, // Never expose internal DRAFT invoices to clients
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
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

        if (!project) return reply.code(404).send({ error: 'Invalid or expired project link' });
        return project;
    });

    // Client approval or revision request (records audit trail, prevents duplicate draft invoices)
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

        const { action, comments, approverName } = parsed.data;
        const alreadyApproved = deliverable.approvals.some((a) => a.action === 'APPROVE');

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

            // Only create one draft invoice upon first approval of a deliverable version
            if (action === 'APPROVE' && !alreadyApproved) {
                const latestScope = await tx.scope.findFirst({
                    where: { projectId: deliverable.projectId },
                    orderBy: { version: 'desc' },
                });
                const existingDraft = await tx.invoice.findFirst({
                    where: { projectId: deliverable.projectId, status: 'DRAFT' },
                });
                if (!existingDraft && latestScope && Number(latestScope.price) > 0) {
                    await tx.invoice.create({
                        data: {
                            projectId: deliverable.projectId,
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

    // Disabled mock payment endpoint — never trust client-submitted payment completion
    server.post('/client/invoices/:id/pay', { preHandler: [clientRateLimit] }, async (_request, reply) => {
        return reply.code(501).send({
            error: 'Online payment processing is not enabled on this workspace. Please pay using the invoice payment link or contact the agency directly.',
        });
    });
}
