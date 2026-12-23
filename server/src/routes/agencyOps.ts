import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { allocateNextInvoiceNumber, SUPPORTED_CURRENCIES } from '../utils/workspace';

const tenantProjectWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
});

const tenantLeadWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [{ companyName: ctx.tenantKey }, { ownerId: ctx.userId }],
});

const addInterval = (date: Date, interval: string): Date => {
    const d = new Date(date);
    if (interval === 'WEEKLY') {
        d.setUTCDate(d.getUTCDate() + 7);
        return d;
    }
    const day = d.getUTCDate();
    const monthsToAdd = interval === 'QUARTERLY' ? 3 : 1;
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + monthsToAdd);
    const maxDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, maxDay));
    return d;
};

const icsDate = (date: Date): string =>
    date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export async function agencyOpsRoutes(server: FastifyInstance) {
    // =========================================================================
    // 1. CRM — Lead History & Follow-up Reminders
    // =========================================================================
    server.get('/leads/:id/activities', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const lead = await prisma.lead.findFirst({ where: { id, ...tenantLeadWhere(ctx) }, select: { id: true } });
        if (!lead) return reply.code(404).send({ error: 'Lead not found' });

        return prisma.leadActivity.findMany({
            where: { leadId: id, companyName: ctx.tenantKey },
            orderBy: { createdAt: 'desc' },
        });
    });

    server.post('/leads/:id/activities', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const schema = z.object({
            type: z.enum(['NOTE', 'FOLLOWUP', 'CALL', 'EMAIL', 'STAGE']).default('NOTE'),
            message: z.string().trim().min(1).max(2000),
            followUpAt: z.string().optional().nullable(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid activity' });

        const lead = await prisma.lead.findFirst({ where: { id, ...tenantLeadWhere(ctx) }, select: { id: true } });
        if (!lead) return reply.code(404).send({ error: 'Lead not found' });

        const nextFollowUp = parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : undefined;
        const [activity] = await prisma.$transaction([
            prisma.leadActivity.create({
                data: {
                    leadId: id,
                    companyName: ctx.tenantKey,
                    type: parsed.data.type,
                    message: parsed.data.message,
                    actorName: ctx.name || ctx.email,
                },
            }),
            ...(parsed.data.followUpAt !== undefined
                ? [prisma.lead.update({
                    where: { id },
                    data: { followUpAt: parsed.data.followUpAt === null ? null : (nextFollowUp && !Number.isNaN(nextFollowUp.getTime()) ? nextFollowUp : null) },
                })]
                : []),
        ]);
        return activity;
    });

    server.get('/crm/followups', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const leads = await prisma.lead.findMany({
            where: {
                ...tenantLeadWhere(ctx),
                followUpAt: { not: null },
                status: { notIn: ['WON', 'LOST'] },
            },
            orderBy: { followUpAt: 'asc' },
            select: {
                id: true, name: true, company: true, email: true, phone: true,
                status: true, priority: true, value: true, followUpAt: true, assignedToName: true,
            },
        });
        const now = Date.now();
        return leads.map((l) => ({
            ...l,
            value: Number(l.value || 0),
            overdue: l.followUpAt ? l.followUpAt.getTime() < now : false,
        }));
    });

    // =========================================================================
    // 2. Projects — Reusable Templates
    // =========================================================================
    server.get('/project-templates', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const rows = await prisma.projectTemplate.findMany({
            where: { companyName: ctx.tenantKey },
            orderBy: { createdAt: 'desc' },
        });
        return rows.map((t) => ({
            id: t.id,
            name: t.name,
            description: t.description,
            defaultPrice: Number(t.defaultPrice || 0),
            tasks: JSON.parse(t.defaultTasksJson || '[]'),
            scopeItems: JSON.parse(t.defaultScopeItemsJson || '[]'),
            createdAt: t.createdAt,
        }));
    });

    server.post('/project-templates', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const schema = z.object({
            name: z.string().trim().min(1).max(160),
            description: z.string().trim().max(1000).optional().nullable(),
            defaultPrice: z.coerce.number().min(0).max(100000000).default(0),
            tasks: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
            scopeItems: z.array(z.object({
                title: z.string().trim().min(1).max(200),
                cost: z.coerce.number().min(0).default(0),
                kind: z.enum(['DELIVERABLE', 'EXCLUSION', 'ASSUMPTION']).default('DELIVERABLE'),
            })).max(50).default([]),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid template' });

        const created = await prisma.projectTemplate.create({
            data: {
                companyName: ctx.tenantKey,
                name: parsed.data.name,
                description: parsed.data.description || null,
                defaultPrice: parsed.data.defaultPrice,
                defaultTasksJson: JSON.stringify(parsed.data.tasks),
                defaultScopeItemsJson: JSON.stringify(parsed.data.scopeItems),
            },
        });
        return {
            id: created.id,
            name: created.name,
            description: created.description,
            defaultPrice: Number(created.defaultPrice || 0),
            tasks: parsed.data.tasks,
            scopeItems: parsed.data.scopeItems,
            createdAt: created.createdAt,
        };
    });

    server.post('/project-templates/:id/instantiate', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const schema = z.object({
            projectName: z.string().trim().min(1).max(160),
            clientEmail: z.string().email().optional().or(z.literal('')).nullable(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid project name' });

        const tpl = await prisma.projectTemplate.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!tpl) return reply.code(404).send({ error: 'Template not found' });

        const tasks: string[] = JSON.parse(tpl.defaultTasksJson || '[]');
        const scopeItems: Array<{ title: string; cost?: number; kind?: string }> = JSON.parse(tpl.defaultScopeItemsJson || '[]');

        const project = await prisma.$transaction(async (tx) => {
            const p = await tx.project.create({
                data: {
                    name: parsed.data.projectName,
                    clientEmail: parsed.data.clientEmail || null,
                    userId: ctx.userId,
                    companyName: ctx.tenantKey,
                    ...(tasks.length ? { tasks: { create: tasks.map((title) => ({ title })) } } : {}),
                },
            });
            if (scopeItems.length || Number(tpl.defaultPrice) > 0) {
                await tx.scope.create({
                    data: {
                        projectId: p.id,
                        version: 1,
                        content: tpl.description || `Initialized from template: ${tpl.name}`,
                        price: tpl.defaultPrice,
                        items: {
                            create: scopeItems.map((it, idx) => ({
                                kind: it.kind || 'DELIVERABLE',
                                title: it.title,
                                cost: Number(it.cost || 0),
                                sortOrder: idx,
                            })),
                        },
                    },
                });
            }
            return p;
        });

        return project;
    });

    server.delete('/project-templates/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const tpl = await prisma.projectTemplate.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!tpl) return reply.code(404).send({ error: 'Template not found' });
        await prisma.projectTemplate.delete({ where: { id } });
        return { success: true };
    });

    // =========================================================================
    // 3. Tasks — Dependencies, Recurrence & Comments
    // =========================================================================
    server.patch('/tasks/:id/meta', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const schema = z.object({
            priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
            startDate: z.string().optional().nullable(),
            dependsOnTaskId: z.string().optional().nullable(),
            recurrence: z.enum(['NONE', 'DAILY', 'WEEKLY', 'MONTHLY']).optional(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid task metadata' });
        if (parsed.data.dependsOnTaskId === id) {
            return reply.code(400).send({ error: 'A task cannot depend on itself.' });
        }

        const existing = await prisma.task.findFirst({ where: { id, project: tenantProjectWhere(ctx) } });
        if (!existing) return reply.code(404).send({ error: 'Task not found' });

        if (parsed.data.dependsOnTaskId) {
            const dep = await prisma.task.findFirst({
                where: { id: parsed.data.dependsOnTaskId, projectId: existing.projectId },
                select: { id: true, dependsOnTaskId: true },
            });
            if (!dep) return reply.code(400).send({ error: 'Dependency task must belong to the same project.' });
            // Prevent circular dependency chains (A -> B -> ... -> A)
            const visited = new Set<string>([id]);
            let cursor: string | null = dep.id;
            while (cursor) {
                if (visited.has(cursor)) {
                    return reply.code(400).send({ error: 'Circular task dependency is not allowed.' });
                }
                visited.add(cursor);
                const parent: { dependsOnTaskId: string | null } | null = await prisma.task.findUnique({ where: { id: cursor }, select: { dependsOnTaskId: true } });
                cursor = parent?.dependsOnTaskId || null;
            }
        }

        const sd = parsed.data.startDate ? new Date(parsed.data.startDate) : undefined;
        return prisma.task.update({
            where: { id },
            data: {
                ...(parsed.data.priority !== undefined ? { priority: parsed.data.priority } : {}),
                ...(parsed.data.recurrence !== undefined ? { recurrence: parsed.data.recurrence } : {}),
                ...(parsed.data.dependsOnTaskId !== undefined ? { dependsOnTaskId: parsed.data.dependsOnTaskId || null } : {}),
                ...(parsed.data.startDate !== undefined
                    ? { startDate: parsed.data.startDate === null ? null : (sd && !Number.isNaN(sd.getTime()) ? sd : null) }
                    : {}),
            },
        });
    });

    server.post('/tasks/:id/complete-recur', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const task = await prisma.task.findFirst({ where: { id, project: tenantProjectWhere(ctx) } });
        if (!task) return reply.code(404).send({ error: 'Task not found' });

        const result = await prisma.$transaction(async (tx) => {
            const completed = await tx.task.updateMany({
                where: { id, status: { not: 'DONE' } },
                data: { status: 'DONE' },
            });
            const updatedTask = await tx.task.findUnique({ where: { id } });
            let nextTask = null;
            if (completed.count > 0 && task.recurrence && task.recurrence !== 'NONE') {
                const base = task.dueDate ? new Date(task.dueDate) : new Date();
                if (task.recurrence === 'DAILY') base.setDate(base.getDate() + 1);
                else if (task.recurrence === 'WEEKLY') base.setDate(base.getDate() + 7);
                else if (task.recurrence === 'MONTHLY') base.setMonth(base.getMonth() + 1);

                nextTask = await tx.task.create({
                    data: {
                        projectId: task.projectId,
                        title: task.title,
                        assignee: task.assignee,
                        priority: task.priority,
                        recurrence: task.recurrence,
                        status: 'TODO',
                        dueDate: base,
                    },
                });
            }
            return { completed: updatedTask, nextTask };
        });
        return result;
    });

    server.get('/tasks/:id/comments', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const task = await prisma.task.findFirst({ where: { id, project: tenantProjectWhere(ctx) }, select: { id: true } });
        if (!task) return reply.code(404).send({ error: 'Task not found' });
        return prisma.taskComment.findMany({
            where: { taskId: id, companyName: ctx.tenantKey },
            orderBy: { createdAt: 'asc' },
        });
    });

    server.post('/tasks/:id/comments', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const schema = z.object({ content: z.string().trim().min(1).max(2000) });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Comment text is required.' });

        const task = await prisma.task.findFirst({ where: { id, project: tenantProjectWhere(ctx) }, select: { id: true } });
        if (!task) return reply.code(404).send({ error: 'Task not found' });

        return prisma.taskComment.create({
            data: {
                taskId: id,
                companyName: ctx.tenantKey,
                authorName: ctx.name || ctx.email,
                authorEmail: ctx.email,
                content: parsed.data.content,
            },
        });
    });

    // =========================================================================
    // 4. Team — Workload, Leave Requests & Permissions Matrix
    // =========================================================================
    server.get('/team/workload', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const now = new Date();
        const [members, tasks, timeEntries, leaves] = await Promise.all([
            prisma.teamMember.findMany({ where: { companyName: ctx.tenantKey } }),
            prisma.task.findMany({ where: { project: tenantProjectWhere(ctx) } }),
            prisma.timeEntry.findMany({ where: { companyName: ctx.tenantKey } }),
            prisma.leaveRequest.findMany({
                where: { companyName: ctx.tenantKey, status: 'APPROVED', startDate: { lte: now }, endDate: { gte: now } },
            }),
        ]);

        const onLeaveEmails = new Set(leaves.map((l) => l.userEmail.toLowerCase()));
        return members.map((m) => {
            const nameLower = m.name.toLowerCase();
            const emailLower = m.email.toLowerCase();
            const assignedTasks = tasks.filter((t) => {
                const a = (t.assignee || '').trim().toLowerCase();
                return Boolean(a) && (a === nameLower || a === emailLower);
            });
            const openTasks = assignedTasks.filter((t) => t.status !== 'DONE');
            const overdueTasks = openTasks.filter((t) => t.dueDate && new Date(t.dueDate) < now);
            const loggedSeconds = timeEntries
                .filter((e) => e.userName.toLowerCase() === nameLower)
                .reduce((s, e) => s + (e.durationSeconds || 0), 0);
            const capacityPct = Math.min(100, openTasks.length * 15);
            return {
                id: m.id,
                name: m.name,
                email: m.email,
                department: m.department || 'GENERAL',
                role: m.role,
                onLeave: onLeaveEmails.has(emailLower) || m.status === 'ON_LEAVE',
                openTasks: openTasks.length,
                overdueTasks: overdueTasks.length,
                completedTasks: assignedTasks.length - openTasks.length,
                loggedHours: Number((loggedSeconds / 3600).toFixed(1)),
                utilizationPct: capacityPct,
                loadLevel: capacityPct >= 85 ? 'OVERLOADED' : capacityPct >= 50 ? 'BUSY' : 'AVAILABLE',
            };
        });
    });

    server.get('/leave-requests', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        return prisma.leaveRequest.findMany({
            where: ctx.isAdmin
                ? { companyName: ctx.tenantKey }
                : { companyName: ctx.tenantKey, userEmail: ctx.email },
            orderBy: { createdAt: 'desc' },
        });
    });

    server.post('/leave-requests', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const schema = z.object({
            startDate: z.string().min(1),
            endDate: z.string().min(1),
            reason: z.string().trim().min(2).max(500),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid leave request' });
        const startDate = new Date(parsed.data.startDate);
        const endDate = new Date(parsed.data.endDate);
        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) {
            return reply.code(400).send({ error: 'End date must be on or after start date.' });
        }
        // Include the entire final day in UTC so single-day leaves register as ON LEAVE
        endDate.setUTCHours(23, 59, 59, 999);
        return prisma.leaveRequest.create({
            data: {
                companyName: ctx.tenantKey,
                userId: ctx.userId,
                userName: ctx.name || ctx.email,
                userEmail: ctx.email,
                startDate,
                endDate,
                reason: parsed.data.reason,
                status: 'PENDING',
            },
        });
    });

    server.patch('/leave-requests/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const schema = z.object({ status: z.enum(['APPROVED', 'REJECTED']) });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Status must be APPROVED or REJECTED.' });

        const req = await prisma.leaveRequest.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!req) return reply.code(404).send({ error: 'Leave request not found' });

        return prisma.leaveRequest.update({
            where: { id },
            data: { status: parsed.data.status, reviewedBy: ctx.name || ctx.email },
        });
    });

    server.get('/team/permissions', { preHandler: [authenticate] }, async () => {
        return {
            roles: ['OWNER / ADMIN', 'SALES', 'DEVELOPER / DESIGNER', 'OPERATIONS'],
            matrix: [
                { module: 'CRM & Proposals', permissions: [true, true, false, true] },
                { module: 'Projects & Tasks', permissions: [true, false, true, true] },
                { module: 'Scope & Change Requests', permissions: [true, false, true, true] },
                { module: 'Invoices, Payments & GST', permissions: [true, false, false, false] },
                { module: 'Team & Leave Approvals', permissions: [true, false, false, false] },
                { module: 'Workspace Settings & Webhooks', permissions: [true, false, false, false] },
                { module: 'Leave Submission & Daily Reports', permissions: [true, true, true, true] },
            ],
        };
    });

    // =========================================================================
    // 5. Reports — Monthly Performance, Profitability & Productivity
    // =========================================================================
    server.get('/reports/overview', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required to view financial reports.' });
        const [projects, invoices, timeEntries, leads, tasks] = await Promise.all([
            prisma.project.findMany({
                where: tenantProjectWhere(ctx),
                include: { scopes: { orderBy: { version: 'desc' }, take: 1 } },
            }),
            prisma.invoice.findMany({
                where: { project: tenantProjectWhere(ctx) },
                include: { payments: true },
            }),
            prisma.timeEntry.findMany({ where: { companyName: ctx.tenantKey } }),
            prisma.lead.findMany({ where: tenantLeadWhere(ctx) }),
            prisma.task.findMany({ where: { project: tenantProjectWhere(ctx) } }),
        ]);

        // Monthly revenue vs labor cost (last 6 months)
        const monthMap = new Map<string, { month: string; invoiced: number; collected: number; laborCost: number }>();
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setUTCDate(1);
            d.setUTCMonth(d.getUTCMonth() - i);
            const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            monthMap.set(key, { month: key, invoiced: 0, collected: 0, laborCost: 0 });
        }
        for (const inv of invoices) {
            const key = new Date(inv.createdAt).toISOString().slice(0, 7);
            const bucket = monthMap.get(key);
            if (bucket) {
                bucket.invoiced += Number(inv.amount || 0);
            }
            for (const p of inv.payments) {
                if (p.status !== 'COMPLETED') continue;
                const pKey = new Date(p.createdAt).toISOString().slice(0, 7);
                const pBucket = monthMap.get(pKey);
                if (pBucket) pBucket.collected += Number(p.amount || 0);
            }
        }
        for (const e of timeEntries) {
            const key = new Date(e.startedAt).toISOString().slice(0, 7);
            const bucket = monthMap.get(key);
            if (bucket) {
                bucket.laborCost += (e.durationSeconds / 3600) * Number(e.hourlyRate || 0);
            }
        }

        const projectProfitability = projects.map((p) => {
            const budget = Number(p.scopes[0]?.price || 0);
            const laborCost = timeEntries
                .filter((e) => e.projectId === p.id)
                .reduce((s, e) => s + (e.durationSeconds / 3600) * Number(e.hourlyRate || 0), 0);
            const collected = invoices
                .filter((i) => i.projectId === p.id)
                .flatMap((i) => i.payments)
                .filter((pm) => pm.status === 'COMPLETED')
                .reduce((s, pm) => s + Number(pm.amount || 0), 0);
            const margin = budget - laborCost;
            return {
                id: p.id,
                name: p.name,
                status: p.status,
                budget: Number(budget.toFixed(2)),
                collected: Number(collected.toFixed(2)),
                laborCost: Number(laborCost.toFixed(2)),
                margin: Number(margin.toFixed(2)),
                marginPct: budget > 0 ? Math.round((margin / budget) * 100) : 0,
            };
        });

        const totalLeads = leads.length;
        const wonLeads = leads.filter((l) => l.status === 'WON').length;
        const doneTasks = tasks.filter((t) => t.status === 'DONE').length;

        const memberHours = new Map<string, number>();
        for (const e of timeEntries) {
            memberHours.set(e.userName, (memberHours.get(e.userName) || 0) + e.durationSeconds / 3600);
        }
        const memberDone = new Map<string, number>();
        for (const t of tasks) {
            if (t.status === 'DONE' && t.assignee) {
                memberDone.set(t.assignee, (memberDone.get(t.assignee) || 0) + 1);
            }
        }
        const memberNames = new Set([...memberHours.keys(), ...memberDone.keys()]);
        const productivity = [...memberNames].map((name) => ({
            name,
            hoursLogged: Number((memberHours.get(name) || 0).toFixed(1)),
            tasksCompleted: memberDone.get(name) || 0,
        }));

        return {
            summary: {
                activeProjects: projects.filter((p) => p.status === 'ACTIVE').length,
                totalRevenueCollected: Number(
                    invoices.flatMap((i) => i.payments).filter((p) => p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount || 0), 0).toFixed(2)
                ),
                totalLaborCost: Number(
                    timeEntries.reduce((s, e) => s + (e.durationSeconds / 3600) * Number(e.hourlyRate || 0), 0).toFixed(2)
                ),
                leadConversionPct: totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0,
                taskCompletionPct: tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0,
            },
            monthly: [...monthMap.values()].map((m) => ({
                ...m,
                invoiced: Number(m.invoiced.toFixed(2)),
                collected: Number(m.collected.toFixed(2)),
                laborCost: Number(m.laborCost.toFixed(2)),
                profit: Number((m.collected - m.laborCost).toFixed(2)),
            })),
            projectProfitability,
            productivity,
        };
    });

    // =========================================================================
    // 6. Finance — Recurring Invoices, UPI Payment Links & Integration Status
    // =========================================================================
    server.get('/finance/recurring', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const rows = await prisma.recurringInvoice.findMany({
            where: { companyName: ctx.tenantKey },
            orderBy: { nextRunAt: 'asc' },
        });
        return rows.map((r) => ({ ...r, amount: Number(r.amount || 0) }));
    });

    server.post('/finance/recurring', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const schema = z.object({
            projectId: z.string().min(1),
            amount: z.coerce.number().positive().max(100000000),
            currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
            interval: z.enum(['WEEKLY', 'MONTHLY', 'QUARTERLY']).default('MONTHLY'),
            nextRunAt: z.string().min(1),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid recurring invoice' });

        const project = await prisma.project.findFirst({ where: { id: parsed.data.projectId, ...tenantProjectWhere(ctx) } });
        if (!project) return reply.code(404).send({ error: 'Project not found' });
        const nextRunAt = new Date(parsed.data.nextRunAt);
        if (Number.isNaN(nextRunAt.getTime())) return reply.code(400).send({ error: 'Invalid start date' });

        const created = await prisma.recurringInvoice.create({
            data: {
                companyName: ctx.tenantKey,
                projectId: project.id,
                amount: parsed.data.amount,
                currency: parsed.data.currency,
                interval: parsed.data.interval,
                nextRunAt,
                active: true,
            },
        });
        return { ...created, amount: Number(created.amount) };
    });

    server.post('/finance/recurring/run-due', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const now = new Date();
        const due = await prisma.recurringInvoice.findMany({
            where: { companyName: ctx.tenantKey, active: true, nextRunAt: { lte: now } },
        });
        const generated: string[] = [];
        for (const r of due) {
            const invNum = await prisma.$transaction(async (tx) => {
                // Atomic claim prevents concurrent duplicate recurring invoices
                const claimed = await tx.recurringInvoice.updateMany({
                    where: { id: r.id, active: true, nextRunAt: r.nextRunAt },
                    data: { lastRunAt: now, nextRunAt: addInterval(r.nextRunAt, r.interval) },
                });
                if (claimed.count === 0) return null;

                const projExists = await tx.project.findUnique({ where: { id: r.projectId }, select: { id: true } });
                if (!projExists) {
                    await tx.recurringInvoice.update({ where: { id: r.id }, data: { active: false } });
                    return null;
                }

                const alloc = await allocateNextInvoiceNumber(tx, ctx.tenantKey);
                const inv = await tx.invoice.create({
                    data: {
                        projectId: r.projectId,
                        invoiceNumber: alloc.invoiceNumber,
                        currency: r.currency || alloc.currency,
                        taxLabel: alloc.taxLabel,
                        taxRate: alloc.taxRate,
                        amount: r.amount,
                        status: 'DRAFT',
                        dueDate: new Date(Date.now() + 14 * 86400000),
                    },
                });
                return inv.invoiceNumber || inv.id;
            });
            if (invNum) generated.push(invNum);
        }
        return { generatedCount: generated.length, invoiceNumbers: generated };
    });

    server.delete('/finance/recurring/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const existing = await prisma.recurringInvoice.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!existing) return reply.code(404).send({ error: 'Recurring schedule not found' });
        await prisma.recurringInvoice.delete({ where: { id } });
        return { success: true };
    });

    server.get('/invoices/:id/upi-link', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const inv = await prisma.invoice.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
            include: { project: { select: { name: true } }, payments: true },
        });
        if (!inv) return reply.code(404).send({ error: 'Invoice not found' });

        const setting = await prisma.workspaceSetting.findUnique({ where: { companyName: ctx.tenantKey } });
        if (!setting?.upiId) {
            return reply.code(400).send({ error: 'Configure your UPI ID in Workspace Settings first.' });
        }
        const invCurrency = (inv.currency || setting.currency || 'USD').toUpperCase();
        if (invCurrency !== 'INR') {
            return reply.code(400).send({ error: 'UPI links are only available for INR invoices.' });
        }
        const paid = inv.payments.filter((p) => p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount || 0), 0);
        const balance = Math.max(0, Number(inv.amount) - paid);
        if (inv.status === 'PAID' || balance <= 0) {
            return reply.code(409).send({ error: 'This invoice is already paid in full.' });
        }
        const params = new URLSearchParams({
            pa: setting.upiId,
            pn: setting.upiPayeeName || setting.displayName || ctx.tenantKey,
            am: balance.toFixed(2),
            cu: 'INR',
            tn: `Invoice ${inv.invoiceNumber || inv.id.slice(0, 8)} - ${inv.project.name}`,
        });
        return {
            upiUrl: `upi://pay?${params.toString()}`,
            upiId: setting.upiId,
            amount: balance,
        };
    });

    server.get('/finance/integrations-status', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const setting = await prisma.workspaceSetting.findUnique({ where: { companyName: ctx.tenantKey } });
        return {
            gstConfigured: Boolean(setting?.gstin),
            upiConfigured: Boolean(setting?.upiId),
            githubTokenConfigured: Boolean(process.env.GITHUB_TOKEN),
            whatsappCloudConfigured: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID),
            googleCalendarTwoWayConfigured: Boolean(process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALENDAR_REDIRECT_URI),
            aiProvider: process.env.GEMINI_API_KEY ? 'gemini' : process.env.OPENAI_API_KEY ? 'openai' : 'smart_engine',
        };
    });

    // =========================================================================
    // 7. Integrations — GitHub Repo Activity, Workspace .ics, WhatsApp Draft
    // =========================================================================
    server.patch('/projects/:id/github', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const schema = z.object({
            githubRepo: z.string().trim().regex(/^(?!\.\.?$)[A-Za-z0-9_.-]+\/(?!\.\.?$)[A-Za-z0-9_.-]+$/, 'Format must be owner/repo').refine((v) => !v.includes('..'), 'Invalid repository path').or(z.literal('')).nullable(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid repo' });

        const project = await prisma.project.findFirst({ where: { id, ...tenantProjectWhere(ctx) } });
        if (!project) return reply.code(404).send({ error: 'Project not found' });
        return prisma.project.update({ where: { id }, data: { githubRepo: parsed.data.githubRepo || null } });
    });

    server.get('/projects/:id/github/activity', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const project = await prisma.project.findFirst({ where: { id, ...tenantProjectWhere(ctx) } });
        if (!project) return reply.code(404).send({ error: 'Project not found' });
        if (!project.githubRepo) return { linked: false, repo: null, commits: [], pulls: [] };

        const headers: Record<string, string> = {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'ScopeSync-BuildsteadStudio',
        };
        if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

        try {
            const [cRes, pRes] = await Promise.all([
                fetch(`https://api.github.com/repos/${project.githubRepo}/commits?per_page=8`, { headers, signal: AbortSignal.timeout(10000) }),
                fetch(`https://api.github.com/repos/${project.githubRepo}/pulls?state=open&per_page=6`, { headers, signal: AbortSignal.timeout(10000) }),
            ]);
            if (cRes.status === 409) {
                return { linked: true, repo: project.githubRepo, commits: [], pulls: [] };
            }
            if (!cRes.ok) {
                return reply.code(502).send({ error: `GitHub API returned HTTP ${cRes.status}. Ensure the repo is public or set GITHUB_TOKEN.` });
            }
            const commitsRaw = await cRes.json();
            const pullsRaw = pRes.ok ? await pRes.json() : [];
            const commitsList = Array.isArray(commitsRaw) ? commitsRaw : [];
            const pullsList = Array.isArray(pullsRaw) ? pullsRaw : [];
            return {
                linked: true,
                repo: project.githubRepo,
                commits: commitsList.map((c: any) => ({
                    sha: String(c.sha || '').slice(0, 7),
                    message: String(c.commit?.message || '').split('\n')[0],
                    author: c.commit?.author?.name || c.author?.login || 'Unknown',
                    date: c.commit?.author?.date,
                    url: c.html_url,
                })),
                pulls: pullsList.map((pr: any) => ({
                    number: pr.number,
                    title: pr.title,
                    author: pr.user?.login || 'Unknown',
                    url: pr.html_url,
                    updatedAt: pr.updated_at,
                })),
            };
        } catch {
            return reply.code(502).send({ error: 'Unable to reach GitHub API right now.' });
        }
    });

    server.get('/integrations/calendar/workspace.ics', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const tasks = await prisma.task.findMany({
            where: { project: tenantProjectWhere(ctx), dueDate: { not: null } },
            include: { project: { select: { name: true } } },
        });
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Buildstead Studio//ScopeSync Workspace//EN',
            `X-WR-CALNAME:ScopeSync - ${ctx.tenantKey}`,
        ];
        for (const t of tasks) {
            if (!t.dueDate) continue;
            const s = new Date(t.dueDate);
            const e = new Date(s.getTime() + 3600000);
            lines.push(
                'BEGIN:VEVENT',
                `UID:${t.id}@scopesync.buildsteadstudio.com`,
                `DTSTAMP:${icsDate(new Date())}`,
                `DTSTART:${icsDate(s)}`,
                `DTEND:${icsDate(e)}`,
                `SUMMARY:${t.title.replace(/[\r\n,;]/g, ' ')}`,
                `DESCRIPTION:Project: ${t.project.name.replace(/[\r\n,;]/g, ' ')} | Status: ${t.status}`,
                'END:VEVENT'
            );
        }
        lines.push('END:VCALENDAR');
        reply.header('Content-Type', 'text/calendar; charset=utf-8');
        reply.header('Content-Disposition', 'attachment; filename="scopesync-workspace-calendar.ics"');
        return lines.join('\r\n');
    });

    server.post('/integrations/whatsapp/draft', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const schema = z.object({
            phone: z.string().trim().min(7).max(20),
            message: z.string().trim().min(1).max(1500),
            sendViaCloudApi: z.boolean().optional(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid phone or message' });
        const digits = parsed.data.phone.replace(/[^\d]/g, '');
        if (!/^\d{7,15}$/.test(digits)) {
            return reply.code(400).send({ error: 'Enter a valid phone number (7–15 digits with country code).' });
        }
        const waLink = `https://wa.me/${digits}?text=${encodeURIComponent(parsed.data.message)}`;

        if (parsed.data.sendViaCloudApi) {
            if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required for automated WhatsApp delivery.' });
            if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID) {
                const res = await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        messaging_product: 'whatsapp',
                        to: digits,
                        type: 'text',
                        text: { body: parsed.data.message },
                    }),
                });
                return { waLink, sent: res.ok, mode: 'cloud_api', status: res.status };
            }
        }
        return { waLink, sent: false, mode: 'click_to_chat' };
    });
}
