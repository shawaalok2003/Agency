"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.projectRoutes = projectRoutes;
const crypto_1 = __importDefault(require("crypto"));
const zod_1 = require("zod");
const index_1 = require("../index");
const auth_1 = require("../utils/auth");
const createProjectSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Project name is required').max(160),
    clientEmail: zod_1.z.string().email('Valid client email is required').optional().or(zod_1.z.literal('')),
    tasks: zod_1.z.array(zod_1.z.string().trim().min(1).max(200)).max(100).optional(),
});
const updateProjectSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1).max(160).optional(),
    clientEmail: zod_1.z.string().email().optional().or(zod_1.z.literal('')),
    status: zod_1.z.enum(['ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
});
const portalSettingsSchema = zod_1.z.object({
    clientTokenExpiresAt: zod_1.z.string().optional().nullable(),
    revoked: zod_1.z.boolean().optional(),
    clientRequireOtp: zod_1.z.boolean().optional(),
});
async function projectRoutes(server) {
    server.post('/projects', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const result = createProjectSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid project data' });
        }
        const ctx = (0, auth_1.getTenantContext)(request.user);
        return index_1.prisma.project.create({
            data: {
                name: result.data.name,
                clientEmail: result.data.clientEmail || null,
                userId: ctx.userId,
                companyName: ctx.tenantKey,
                // A nested write rolls back the project if any initial task fails.
                ...(result.data.tasks?.length ? {
                    tasks: { create: result.data.tasks.map(title => ({ title })) },
                } : {}),
            },
        });
    });
    server.get('/projects', { preHandler: [auth_1.authenticate] }, async (request) => {
        const ctx = (0, auth_1.getTenantContext)(request.user);
        return index_1.prisma.project.findMany({
            where: {
                OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
            },
            orderBy: { updatedAt: 'desc' },
            include: {
                invoices: { include: { payments: true } },
                tasks: { include: { subtasks: true }, orderBy: { createdAt: 'desc' } },
                deliverables: {
                    include: { approvals: { orderBy: { createdAt: 'desc' } } },
                    orderBy: { version: 'desc' },
                },
                scopes: { orderBy: { version: 'desc' }, take: 1 },
                _count: {
                    select: { deliverables: true, invoices: true, tasks: true, changeRequests: true },
                },
            },
        });
    });
    server.get('/projects/:id', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { id } = request.params;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        const project = await index_1.prisma.project.findFirst({
            where: {
                id,
                OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
            },
            include: {
                scopes: {
                    orderBy: { version: 'desc' },
                    include: {
                        items: { orderBy: { sortOrder: 'asc' } },
                        approvals: { orderBy: { approvedAt: 'desc' } },
                    },
                },
                changeRequests: { orderBy: { createdAt: 'desc' } },
                deliverables: {
                    include: { approvals: { orderBy: { createdAt: 'desc' } } },
                    orderBy: { version: 'desc' },
                },
                invoices: {
                    include: { payments: true },
                    orderBy: { createdAt: 'desc' },
                },
                tasks: {
                    include: { subtasks: true },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });
        if (!project)
            return reply.code(404).send({ error: 'Project not found' });
        return project;
    });
    server.patch('/projects/:id', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { id } = request.params;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        const parsed = updateProjectSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid update payload' });
        }
        const existing = await index_1.prisma.project.findFirst({
            where: { id, OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] },
        });
        if (!existing)
            return reply.code(404).send({ error: 'Project not found' });
        return index_1.prisma.project.update({
            where: { id },
            data: {
                ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
                ...(parsed.data.clientEmail !== undefined ? { clientEmail: parsed.data.clientEmail || null } : {}),
                ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
            },
        });
    });
    // Update Client Portal Security Controls (expiry date, revoke/restore, email OTP gate)
    server.patch('/projects/:id/portal-settings', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { id } = request.params;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Only workspace admins can manage client portal security.' });
        }
        const parsed = portalSettingsSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid portal settings' });
        }
        const existing = await index_1.prisma.project.findFirst({
            where: { id, OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] },
        });
        if (!existing)
            return reply.code(404).send({ error: 'Project not found' });
        const parsedExpiry = parsed.data.clientTokenExpiresAt === null
            ? null
            : parsed.data.clientTokenExpiresAt
                ? new Date(parsed.data.clientTokenExpiresAt)
                : undefined;
        const updated = await index_1.prisma.project.update({
            where: { id },
            data: {
                ...(parsedExpiry !== undefined && (parsedExpiry === null || !Number.isNaN(parsedExpiry.getTime()))
                    ? { clientTokenExpiresAt: parsedExpiry }
                    : {}),
                ...(parsed.data.revoked !== undefined
                    ? { clientTokenRevokedAt: parsed.data.revoked ? new Date() : null }
                    : {}),
                ...(parsed.data.clientRequireOtp !== undefined
                    ? { clientRequireOtp: parsed.data.clientRequireOtp }
                    : {}),
            },
            select: {
                id: true,
                name: true,
                clientAccessParam: true,
                clientTokenExpiresAt: true,
                clientTokenRevokedAt: true,
                clientRequireOtp: true,
            },
        });
        return updated;
    });
    // Rotate (revoke old & regenerate) client portal magic-link token
    server.post('/projects/:id/client-token/rotate', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { id } = request.params;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Only workspace admins can rotate client portal links.' });
        }
        const existing = await index_1.prisma.project.findFirst({
            where: { id, OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] },
        });
        if (!existing)
            return reply.code(404).send({ error: 'Project not found' });
        const updated = await index_1.prisma.project.update({
            where: { id },
            data: { clientAccessParam: crypto_1.default.randomUUID(), clientTokenRevokedAt: null },
            select: {
                id: true,
                name: true,
                clientAccessParam: true,
                clientTokenExpiresAt: true,
                clientTokenRevokedAt: true,
                clientRequireOtp: true,
            },
        });
        return { success: true, project: updated, message: 'Previous client portal link has been revoked.' };
    });
    server.delete('/projects/:id', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const { id } = request.params;
        const ctx = (0, auth_1.getTenantContext)(request.user);
        const project = await index_1.prisma.project.findFirst({
            where: ctx.isAdmin
                ? { id, OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] }
                : { id, userId: ctx.userId },
        });
        if (!project) {
            return reply.code(404).send({ error: 'Project not found or you do not have permission to delete it.' });
        }
        await index_1.prisma.$transaction(async (tx) => {
            const tasks = await tx.task.findMany({ where: { projectId: id }, select: { id: true } });
            const taskIds = tasks.map((t) => t.id);
            if (taskIds.length > 0) {
                await tx.subtask.deleteMany({ where: { taskId: { in: taskIds } } });
                await tx.task.deleteMany({ where: { id: { in: taskIds } } });
            }
            const deliverables = await tx.deliverable.findMany({ where: { projectId: id }, select: { id: true } });
            const deliverableIds = deliverables.map((d) => d.id);
            if (deliverableIds.length > 0) {
                await tx.approvalAuditLog.deleteMany({ where: { deliverableId: { in: deliverableIds } } });
                await tx.deliverable.deleteMany({ where: { id: { in: deliverableIds } } });
            }
            const invoices = await tx.invoice.findMany({ where: { projectId: id }, select: { id: true } });
            const invoiceIds = invoices.map((i) => i.id);
            if (invoiceIds.length > 0) {
                await tx.payment.deleteMany({ where: { invoiceId: { in: invoiceIds } } });
                await tx.invoice.deleteMany({ where: { id: { in: invoiceIds } } });
            }
            await tx.recurringInvoice.deleteMany({ where: { projectId: id } });
            await tx.scopeChangeRequest.deleteMany({ where: { projectId: id } });
            await tx.scope.deleteMany({ where: { projectId: id } });
            await tx.project.delete({ where: { id } });
        });
        return { success: true, message: 'Project and all related data deleted successfully' };
    });
}
