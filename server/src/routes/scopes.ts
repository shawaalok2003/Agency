import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';

const createScopeSchema = z.object({
    content: z.string().trim().min(1, 'Scope content is required').max(20000),
    price: z.coerce.number().min(0).max(100000000).optional(),
});

const findAuthorizedProject = (projectId: string, ctx: ReturnType<typeof getTenantContext>) =>
    prisma.project.findFirst({
        where: {
            id: projectId,
            OR: [
                { companyName: ctx.tenantKey },
                { userId: ctx.userId },
            ],
        },
    });

export async function scopeRoutes(server: FastifyInstance) {
    // Create a new scope version (never mutates historical/locked versions)
    server.post('/projects/:projectId/scopes', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const result = createScopeSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid scope input' });
        }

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
                    price: result.data.price ?? 0,
                    isLocked: false,
                },
            });
        });

        return scope;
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
        });
    });

    // Get all scope versions for a project
    server.get('/projects/:projectId/scopes', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        return prisma.scope.findMany({
            where: { projectId },
            orderBy: { version: 'desc' },
        });
    });
}
