import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { csvEscape, dispatchWorkspaceWebhook, isSafeWebhookUrl } from '../utils/webhooks';

const webhookSchema = z.object({
    label: z.string().trim().min(1, 'Label is required').max(80),
    url: z.string().url('Valid webhook URL is required'),
    events: z.string().trim().min(1).max(300).default('ALL'),
});

const icsEscape = (value: string): string =>
    String(value || '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,');

const icsDateOnly = (date: Date): string =>
    date.toISOString().slice(0, 10).replace(/-/g, '');

export async function integrationRoutes(server: FastifyInstance) {
    // --- CSV / Accounting Exports (formula-injection safe) ---
    server.get('/integrations/export/invoices.csv', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });

        const invoices = await prisma.invoice.findMany({
            where: { project: { OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] } },
            include: { project: { select: { name: true, clientEmail: true } }, payments: true },
            orderBy: { createdAt: 'desc' },
        });

        const header = ['Invoice Number', 'Project', 'Client Email', 'Currency', 'Amount', 'Paid', 'Balance', 'Status', 'Due Date', 'Created At'].join(',');
        const rows = invoices.map((inv) => {
            const total = Number(inv.amount || 0);
            const paid = inv.payments.filter((p) => p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount || 0), 0);
            const balance = Math.max(0, total - paid);
            return [
                inv.invoiceNumber || inv.id.slice(0, 8),
                inv.project?.name || '',
                inv.project?.clientEmail || '',
                inv.currency || 'USD',
                total.toFixed(2),
                paid.toFixed(2),
                balance.toFixed(2),
                inv.status,
                inv.dueDate ? new Date(inv.dueDate).toISOString().slice(0, 10) : '',
                new Date(inv.createdAt).toISOString().slice(0, 10),
            ].map(csvEscape).join(',');
        });

        reply.header('Content-Type', 'text/csv; charset=utf-8');
        reply.header('Content-Disposition', 'attachment; filename="scopesync-invoices.csv"');
        return [header, ...rows].join('\n');
    });

    server.get('/integrations/export/projects.csv', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const projects = await prisma.project.findMany({
            where: { OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] },
            include: { scopes: { orderBy: { version: 'desc' }, take: 1 } },
            orderBy: { createdAt: 'desc' },
        });

        const header = ['Project ID', 'Name', 'Client Email', 'Status', 'Latest Scope Version', 'Scope Budget', 'Created At'].join(',');
        const rows = projects.map((p) => [
            p.id,
            p.name,
            p.clientEmail || '',
            p.status,
            p.scopes[0]?.version || 0,
            Number(p.scopes[0]?.price || 0).toFixed(2),
            new Date(p.createdAt).toISOString().slice(0, 10),
        ].map(csvEscape).join(','));

        reply.header('Content-Type', 'text/csv; charset=utf-8');
        reply.header('Content-Disposition', 'attachment; filename="scopesync-projects.csv"');
        return [header, ...rows].join('\n');
    });

    server.get('/integrations/export/time.csv', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const entries = await prisma.timeEntry.findMany({
            where: { companyName: ctx.tenantKey },
            include: { project: { select: { name: true } } },
            orderBy: { createdAt: 'desc' },
        });

        const header = ['Project', 'Member', 'Description', 'Billable', 'Hours', 'Hourly Rate', 'Labor Cost', 'Date'].join(',');
        const rows = entries.map((e) => {
            const hrs = e.durationSeconds / 3600;
            const rate = Number(e.hourlyRate || 0);
            return [
                e.project?.name || '',
                e.userName,
                e.description || '',
                e.billable ? 'YES' : 'NO',
                hrs.toFixed(2),
                rate.toFixed(2),
                (hrs * rate).toFixed(2),
                new Date(e.startedAt).toISOString().slice(0, 10),
            ].map(csvEscape).join(',');
        });

        reply.header('Content-Type', 'text/csv; charset=utf-8');
        reply.header('Content-Disposition', 'attachment; filename="scopesync-time-logs.csv"');
        return [header, ...rows].join('\n');
    });

    // --- Outbound Webhooks & Slack Incoming Webhooks ---
    server.get('/integrations/webhooks', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        return prisma.webhookEndpoint.findMany({
            where: { companyName: ctx.tenantKey },
            select: {
                id: true,
                label: true,
                url: true,
                events: true,
                active: true,
                lastStatus: true,
                lastTriggeredAt: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    });

    server.post('/integrations/webhooks', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });

        const parsed = webhookSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid webhook input' });
        }
        if (!isSafeWebhookUrl(parsed.data.url)) {
            return reply.code(400).send({ error: 'Webhook URL must be a public HTTP(S) endpoint (HTTPS required in production).' });
        }

        const secret = `whsec_${crypto.randomBytes(20).toString('hex')}`;
        const created = await prisma.webhookEndpoint.create({
            data: {
                companyName: ctx.tenantKey,
                label: parsed.data.label,
                url: parsed.data.url,
                events: parsed.data.events,
                secret,
                active: true,
            },
        });
        return {
            id: created.id,
            label: created.label,
            url: created.url,
            events: created.events,
            active: created.active,
            secret, // Shown once at creation
        };
    });

    server.post('/integrations/webhooks/:id/test', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const ep = await prisma.webhookEndpoint.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!ep) return reply.code(404).send({ error: 'Webhook not found' });

        await dispatchWorkspaceWebhook(ctx.tenantKey, 'webhook.test', {
            title: `Test event for "${ep.label}"`,
            message: 'ScopeSync outbound webhook connection is working.',
        });

        const updated = await prisma.webhookEndpoint.findUnique({
            where: { id },
            select: { lastStatus: true, lastTriggeredAt: true },
        });
        return { success: true, ...updated };
    });

    server.delete('/integrations/webhooks/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required.' });
        const { id } = request.params as { id: string };
        const ep = await prisma.webhookEndpoint.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!ep) return reply.code(404).send({ error: 'Webhook not found' });
        await prisma.webhookEndpoint.delete({ where: { id } });
        return { success: true };
    });

    // --- Google Calendar / Apple Calendar / Outlook compatible iCalendar (.ics) Export ---
    server.get('/projects/:projectId/calendar.ics', { preHandler: [authenticate] }, async (request, reply) => {
        const { projectId } = request.params as { projectId: string };
        const ctx = getTenantContext((request as any).user);
        const project = await prisma.project.findFirst({
            where: { id: projectId, OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }] },
            include: { tasks: { where: { dueDate: { not: null } } } },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Buildstead Studio//ScopeSync//EN',
            `X-WR-CALNAME:${icsEscape(project.name)}`,
        ];

        const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        for (const task of project.tasks) {
            if (!task.dueDate) continue;
            const start = new Date(task.dueDate);
            const end = new Date(start.getTime() + 86400000);
            lines.push(
                'BEGIN:VEVENT',
                `UID:${task.id}@scopesync.buildsteadstudio.com`,
                `DTSTAMP:${stamp}`,
                `DTSTART;VALUE=DATE:${icsDateOnly(start)}`,
                `DTEND;VALUE=DATE:${icsDateOnly(end)}`,
                `SUMMARY:${icsEscape(task.title)}`,
                `DESCRIPTION:${icsEscape(`Project: ${project.name} | Status: ${task.status}`)}`,
                'END:VEVENT'
            );
        }
        lines.push('END:VCALENDAR');

        reply.header('Content-Type', 'text/calendar; charset=utf-8');
        reply.header('Content-Disposition', `attachment; filename="scopesync-${project.id.slice(0, 8)}.ics"`);
        return lines.join('\r\n');
    });
}
