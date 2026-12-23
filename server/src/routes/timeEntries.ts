import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';

const startTimerSchema = z.object({
    taskId: z.string().optional().nullable(),
    description: z.string().trim().max(300).optional(),
    hourlyRate: z.coerce.number().min(0).max(10000).default(0),
    billable: z.boolean().default(true),
});

const manualEntrySchema = z.object({
    taskId: z.string().optional().nullable(),
    description: z.string().trim().min(1, 'Description is required').max(300),
    hours: z.coerce.number().min(0).max(500).default(0),
    minutes: z.coerce.number().int().min(0).max(59).default(0),
    hourlyRate: z.coerce.number().min(0).max(10000).default(0),
    billable: z.boolean().default(true),
});

const findAuthorizedProject = (projectId: string, ctx: ReturnType<typeof getTenantContext>) =>
    prisma.project.findFirst({
        where: {
            id: projectId,
            OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
        },
        include: {
            scopes: { orderBy: { version: 'desc' }, take: 1 },
        },
    });

export async function timeEntryRoutes(server: FastifyInstance) {
    // Get project time entries + live Budget Used vs. Remaining margin summary
    server.get('/projects/:projectId/time', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);
        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const entries = await prisma.timeEntry.findMany({
            where: { projectId, companyName: ctx.tenantKey },
            orderBy: { createdAt: 'desc' },
        });

        const activeTimer = entries.find((e) => !e.endedAt && e.userId === ctx.userId) || null;
        const nowMs = Date.now();

        let totalSeconds = 0;
        let billableSeconds = 0;
        let totalLaborCost = 0;

        const mapped = entries.map((e) => {
            const liveSeconds = e.endedAt
                ? e.durationSeconds
                : Math.max(0, Math.floor((nowMs - new Date(e.startedAt).getTime()) / 1000));
            const hours = liveSeconds / 3600;
            const cost = Number((hours * Number(e.hourlyRate || 0)).toFixed(2));
            totalSeconds += liveSeconds;
            if (e.billable) {
                billableSeconds += liveSeconds;
                totalLaborCost += cost;
            }
            return {
                ...e,
                durationSeconds: liveSeconds,
                hourlyRate: Number(e.hourlyRate || 0),
                cost,
            };
        });

        const scopeBudget = Number(project.scopes?.[0]?.price || 0);
        const roundedCost = Number(totalLaborCost.toFixed(2));
        const budgetRemaining = Number((scopeBudget - roundedCost).toFixed(2));
        const budgetUsedPct = scopeBudget > 0 ? Number(((roundedCost / scopeBudget) * 100).toFixed(1)) : 0;
        const marginStatus = scopeBudget <= 0
            ? 'NO_BUDGET'
            : budgetUsedPct > 100
                ? 'OVER_BUDGET'
                : budgetUsedPct >= 75
                    ? 'AT_RISK'
                    : 'HEALTHY';

        return {
            entries: mapped,
            activeTimer,
            summary: {
                totalHours: Number((totalSeconds / 3600).toFixed(2)),
                billableHours: Number((billableSeconds / 3600).toFixed(2)),
                totalLaborCost: roundedCost,
                scopeBudget,
                budgetRemaining,
                budgetUsedPct,
                marginStatus,
            },
        };
    });

    // Start live task-level timer
    server.post('/projects/:projectId/time/start', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);
        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const parsed = startTimerSchema.safeParse(request.body || {});
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid timer input' });
        }

        const existingRunning = await prisma.timeEntry.findFirst({
            where: { userId: ctx.userId, endedAt: null },
        });
        if (existingRunning) {
            return reply.code(409).send({ error: 'You already have a running timer. Stop it before starting a new one.' });
        }

        return prisma.timeEntry.create({
            data: {
                companyName: ctx.tenantKey,
                projectId,
                taskId: parsed.data.taskId || null,
                userId: ctx.userId,
                userName: ctx.name,
                description: parsed.data.description || 'Task work session',
                startedAt: new Date(),
                hourlyRate: parsed.data.hourlyRate,
                billable: parsed.data.billable,
            },
        });
    });

    // Stop live timer
    server.post('/projects/:projectId/time/:entryId/stop', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId, entryId } = request.params as { projectId: string; entryId: string };
        const ctx = getTenantContext((request as any).user);
        const entry = await prisma.timeEntry.findFirst({
            where: { id: entryId, projectId, companyName: ctx.tenantKey },
        });
        if (!entry) return reply.code(404).send({ error: 'Timer entry not found' });
        if (entry.userId !== ctx.userId && !ctx.isAdmin) {
            return reply.code(403).send({ error: 'You can only stop your own timer.' });
        }
        if (entry.endedAt) return entry;

        const endedAt = new Date();
        const durationSeconds = Math.max(1, Math.floor((endedAt.getTime() - new Date(entry.startedAt).getTime()) / 1000));
        // Atomic update prevents concurrent stop calls from overwriting duration
        const claimed = await prisma.timeEntry.updateMany({
            where: { id: entryId, projectId, companyName: ctx.tenantKey, endedAt: null },
            data: { endedAt, durationSeconds },
        });
        if (claimed.count === 0) {
            return prisma.timeEntry.findUnique({ where: { id: entryId } });
        }
        return prisma.timeEntry.findUnique({ where: { id: entryId } });
    });

    // Log manual time entry
    server.post('/projects/:projectId/time', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);
        const project = await findAuthorizedProject(projectId, ctx);
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const parsed = manualEntrySchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid time log' });
        }

        const durationSeconds = Math.round(parsed.data.hours * 3600 + parsed.data.minutes * 60);
        if (durationSeconds <= 0) {
            return reply.code(400).send({ error: 'Enter at least 1 minute of time.' });
        }

        const endedAt = new Date();
        const startedAt = new Date(endedAt.getTime() - durationSeconds * 1000);

        return prisma.timeEntry.create({
            data: {
                companyName: ctx.tenantKey,
                projectId,
                taskId: parsed.data.taskId || null,
                userId: ctx.userId,
                userName: ctx.name,
                description: parsed.data.description,
                startedAt,
                endedAt,
                durationSeconds,
                hourlyRate: parsed.data.hourlyRate,
                billable: parsed.data.billable,
            },
        });
    });

    // Delete time entry
    server.delete('/projects/:projectId/time/:entryId', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId, entryId } = request.params as { projectId: string; entryId: string };
        const ctx = getTenantContext((request as any).user);
        const entry = await prisma.timeEntry.findFirst({
            where: { id: entryId, projectId, companyName: ctx.tenantKey },
        });
        if (!entry) return reply.code(404).send({ error: 'Time entry not found' });
        if (entry.userId !== ctx.userId && !ctx.isAdmin) {
            return reply.code(403).send({ error: 'Only the entry owner or an admin can delete this time log.' });
        }
        await prisma.timeEntry.delete({ where: { id: entryId } });
        return { success: true };
    });
}
