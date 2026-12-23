import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const createTaskSchema = z.object({
    projectId: z.string().min(1, 'projectId is required'),
    title: z.string().trim().min(1, 'Task title is required').max(200),
    assignee: z.string().trim().max(120).optional().nullable(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).default('TODO'),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
    dueDate: z.string().optional().nullable(),
});

const updateTaskSchema = z.object({
    title: z.string().trim().min(1).max(200).optional(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    assignee: z.string().trim().max(120).optional().nullable(),
    dueDate: z.string().optional().nullable(),
});

const createSubtaskSchema = z.object({
    title: z.string().trim().min(1, 'Subtask title is required').max(200),
});

const updateSubtaskSchema = z.object({
    completed: z.boolean().optional(),
    title: z.string().trim().min(1).max(200).optional(),
});

const tenantProjectWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [
        { companyName: ctx.tenantKey },
        { userId: ctx.userId },
    ],
});

export async function taskRoutes(server: FastifyInstance) {
    // Get all tasks within caller's workspace
    server.get('/tasks', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        return prisma.task.findMany({
            where: { project: tenantProjectWhere(ctx) },
            include: {
                project: { select: { id: true, name: true, clientEmail: true } },
                subtasks: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    });

    // Get all tasks for a specific authorized project
    server.get('/projects/:projectId/tasks', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);

        const project = await prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
            select: { id: true },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        return prisma.task.findMany({
            where: { projectId },
            include: { subtasks: true },
            orderBy: { createdAt: 'desc' },
        });
    });

    // Create a new task
    server.post('/tasks', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const parsed = createTaskSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid task data' });
        }

        const project = await prisma.project.findFirst({
            where: { id: parsed.data.projectId, ...tenantProjectWhere(ctx) },
            select: { id: true, name: true },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const parsedDueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined;
        const task = await prisma.task.create({
            data: {
                projectId: project.id,
                title: parsed.data.title,
                assignee: parsed.data.assignee || null,
                status: parsed.data.status,
                priority: parsed.data.priority,
                dueDate: parsedDueDate && !Number.isNaN(parsedDueDate.getTime()) ? parsedDueDate : undefined,
            },
            include: {
                subtasks: true,
                project: { select: { id: true, name: true } },
            },
        });

        sendProcessUpdateEmail({
            to: ctx.email,
            category: 'TASK',
            title: `New Task Created: "${task.title}"`,
            description: `A new task was created in project "${project.name}".`,
            projectName: project.name,
            metaDetails: [
                { label: 'Task Name', value: task.title },
                { label: 'Status', value: task.status },
                { label: 'Assignee', value: task.assignee || 'Unassigned' },
                { label: 'Due Date', value: task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'None' },
            ],
            actionText: 'View Task in Project',
            actionUrl: `${getWebUrl()}/projects/${task.projectId}`,
        }).catch((err) => console.error('[Email Notification Error]', err));

        return task;
    });

    // Update a task (tenant verified)
    server.patch('/tasks/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const parsed = updateTaskSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid task update' });
        }

        const existing = await prisma.task.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
            include: { project: { select: { id: true, name: true } } },
        });
        if (!existing) return reply.code(404).send({ error: 'Task not found' });

        const parsedDueDate = parsed.data.dueDate === null
            ? null
            : parsed.data.dueDate
                ? new Date(parsed.data.dueDate)
                : undefined;

        const task = await prisma.task.update({
            where: { id },
            data: {
                ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
                ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
                ...(parsed.data.priority !== undefined ? { priority: parsed.data.priority } : {}),
                ...(parsed.data.assignee !== undefined ? { assignee: parsed.data.assignee } : {}),
                ...(parsedDueDate !== undefined && (parsedDueDate === null || !Number.isNaN(parsedDueDate.getTime()))
                    ? { dueDate: parsedDueDate }
                    : {}),
            },
            include: {
                subtasks: true,
                project: { select: { id: true, name: true } },
            },
        });

        if (parsed.data.status && parsed.data.status !== existing.status) {
            sendProcessUpdateEmail({
                to: ctx.email,
                category: 'TASK',
                title: `Task Updated: "${task.title}" → ${task.status}`,
                description: `Task "${task.title}" moved to "${task.status}".`,
                projectName: task.project?.name,
                metaDetails: [
                    { label: 'Task', value: task.title },
                    { label: 'New Status', value: task.status },
                    { label: 'Assignee', value: task.assignee || 'Unassigned' },
                ],
                actionText: 'Open Project',
                actionUrl: `${getWebUrl()}/projects/${task.projectId}`,
            }).catch((err) => console.error('[Email Notification Error]', err));
        }

        return task;
    });

    // Delete a task (tenant verified, transactional)
    server.delete('/tasks/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };

        const existing = await prisma.task.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
            select: { id: true },
        });
        if (!existing) return reply.code(404).send({ error: 'Task not found' });

        await prisma.$transaction([
            prisma.task.updateMany({ where: { dependsOnTaskId: id }, data: { dependsOnTaskId: null } }),
            prisma.subtask.deleteMany({ where: { taskId: id } }),
            prisma.task.delete({ where: { id } }),
        ]);

        return { success: true };
    });

    // Add a subtask (tenant verified)
    server.post('/tasks/:taskId/subtasks', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { taskId } = request.params as { taskId: string };
        const parsed = createSubtaskSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid subtask' });
        }

        const task = await prisma.task.findFirst({
            where: { id: taskId, project: tenantProjectWhere(ctx) },
            select: { id: true },
        });
        if (!task) return reply.code(404).send({ error: 'Task not found' });

        return prisma.subtask.create({
            data: { taskId, title: parsed.data.title, completed: false },
        });
    });

    // Update a subtask (tenant verified)
    server.patch('/tasks/subtasks/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const parsed = updateSubtaskSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid subtask update' });
        }

        const existing = await prisma.subtask.findFirst({
            where: { id, task: { project: tenantProjectWhere(ctx) } },
            select: { id: true },
        });
        if (!existing) return reply.code(404).send({ error: 'Subtask not found' });

        return prisma.subtask.update({
            where: { id },
            data: {
                ...(parsed.data.completed !== undefined ? { completed: parsed.data.completed } : {}),
                ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
            },
        });
    });

    // Delete subtask (tenant verified)
    server.delete('/tasks/subtasks/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };

        const existing = await prisma.subtask.findFirst({
            where: { id, task: { project: tenantProjectWhere(ctx) } },
            select: { id: true },
        });
        if (!existing) return reply.code(404).send({ error: 'Subtask not found' });

        await prisma.subtask.delete({ where: { id } });
        return { success: true };
    });
}
