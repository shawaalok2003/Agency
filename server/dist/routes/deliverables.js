"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliverableRoutes = deliverableRoutes;
const zod_1 = require("zod");
const index_1 = require("../index");
const auth_1 = require("../utils/auth");
const rateLimit_1 = require("../utils/rateLimit");
const emailService_1 = require("../services/emailService");
const config_1 = require("../utils/config");
const createDeliverableSchema = zod_1.z.object({
    projectId: zod_1.z.string().min(1, 'projectId is required'),
    fileUrl: zod_1.z
        .string()
        .url('Please provide a valid URL')
        .refine((u) => /^https?:\/\//i.test(u), 'Only http(s) URLs are allowed'),
    notes: zod_1.z.string().max(4000).optional().nullable(),
});
const approvalSchema = zod_1.z.object({
    action: zod_1.z.enum(['APPROVE', 'REQUEST_CHANGES']),
    comments: zod_1.z.string().trim().max(4000).optional(),
    approverName: zod_1.z.string().trim().max(120).optional(),
});
const clientRateLimit = (0, rateLimit_1.createRateLimiter)({ name: 'client-portal', max: 60, windowMs: 60 * 1000 });
const tenantProjectWhere = (ctx) => ({
    OR: [
        { companyName: ctx.tenantKey },
        { userId: ctx.userId },
    ],
});
async function deliverableRoutes(server) {
    // Agency uploads deliverable link
    server.post('/deliverables', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const result = createDeliverableSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid deliverable payload' });
        }
        const { projectId, fileUrl, notes } = result.data;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        const project = await index_1.prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
        });
        if (!project)
            return reply.code(404).send({ error: 'Project not found' });
        const deliverable = await index_1.prisma.$transaction(async (tx) => {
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
    server.post('/projects/:projectId/deliverables', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { projectId } = request.params;
        const body = request.body || {};
        const result = createDeliverableSchema.safeParse({
            projectId,
            fileUrl: body.fileUrl,
            notes: body.notes,
        });
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid deliverable payload' });
        }
        const ctx = (0, auth_1.getTenantContext)(request.user);
        const project = await index_1.prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
        });
        if (!project)
            return reply.code(404).send({ error: 'Project not found' });
        const deliverable = await index_1.prisma.$transaction(async (tx) => {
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
    server.get('/deliverables', { preHandler: [auth_1.authenticate] }, async (request) => {
        const ctx = (0, auth_1.getTenantContext)(request.user);
        return index_1.prisma.deliverable.findMany({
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
    server.delete('/deliverables/:id', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { id } = request.params;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        const deliverable = await index_1.prisma.deliverable.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
            select: { id: true },
        });
        if (!deliverable)
            return reply.code(404).send({ error: 'Deliverable not found' });
        await index_1.prisma.$transaction([
            index_1.prisma.approvalAuditLog.deleteMany({ where: { deliverableId: id } }),
            index_1.prisma.deliverable.delete({ where: { id } }),
        ]);
        return { success: true };
    });
    // Public client portal view (strict projection — never leaks internal IDs, companyName, or token)
    server.get('/client/access/:token', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { token } = request.params;
        if (!token || token.length < 8) {
            return reply.code(404).send({ error: 'Invalid or expired project link' });
        }
        const project = await index_1.prisma.project.findUnique({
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
        if (!project)
            return reply.code(404).send({ error: 'Invalid or expired project link' });
        return project;
    });
    // Client approval or revision request (records audit trail, prevents duplicate draft invoices)
    server.post('/client/deliverables/:id/approve', { preHandler: [clientRateLimit] }, async (request, reply) => {
        const { id } = request.params;
        const clientToken = request.headers['x-client-token'];
        if (!clientToken)
            return reply.code(401).send({ error: 'Missing client access token' });
        const parsed = approvalSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid approval input' });
        }
        const deliverable = await index_1.prisma.deliverable.findUnique({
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
        const approval = await index_1.prisma.$transaction(async (tx) => {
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
            (0, emailService_1.sendProcessUpdateEmail)({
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
                actionUrl: `${(0, config_1.getWebUrl)()}/projects/${deliverable.projectId}`,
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
