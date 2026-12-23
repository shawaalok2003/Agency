import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const createLeadSchema = z.object({
    name: z.string().trim().min(1, 'Lead name is required').max(160),
    company: z.string().trim().max(160).optional().nullable(),
    email: z.string().email().optional().or(z.literal('')).nullable(),
    phone: z.string().trim().max(40).optional().nullable(),
    value: z.coerce.number().min(0).max(100000000).optional(),
    status: z.enum(['NEW', 'DISCUSSION', 'PROPOSAL', 'WON', 'LOST']).optional(),
    assignedToEmail: z.string().email().optional().or(z.literal('')).nullable(),
    assignedToName: z.string().trim().max(120).optional().nullable(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    followUpAt: z.string().optional().nullable(),
    notes: z.string().max(5000).optional().nullable(),
});

const updateLeadSchema = createLeadSchema.partial();

const statusSchema = z.object({
    status: z.enum(['NEW', 'DISCUSSION', 'PROPOSAL', 'WON', 'LOST']),
});

const winLeadSchema = z.object({
    clientEmail: z.string().email().optional().or(z.literal('')),
    projectName: z.string().trim().min(1).max(160).optional(),
});

const tenantLeadWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [
        { companyName: ctx.tenantKey },
        { ownerId: ctx.userId },
    ],
});

export async function leadRoutes(server: FastifyInstance) {
    // GET ALL LEADS (strictly scoped to caller's workspace)
    server.get('/leads', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        return prisma.lead.findMany({
            where: tenantLeadWhere(ctx),
            orderBy: { createdAt: 'desc' },
        });
    });

    // CREATE LEAD
    server.post('/leads', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const result = createLeadSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid lead data' });
        }

        const assignedToEmail = result.data.assignedToEmail || (ctx.role === 'SALES' ? ctx.email : null);
        const assignedToName = result.data.assignedToName || (ctx.role === 'SALES' ? ctx.name : null);

        const parsedFollowUp = result.data.followUpAt ? new Date(result.data.followUpAt) : null;
        if (parsedFollowUp && Number.isNaN(parsedFollowUp.getTime())) {
            return reply.code(400).send({ error: 'Invalid follow-up date.' });
        }

        const lead = await prisma.lead.create({
            data: {
                name: result.data.name,
                company: result.data.company || null,
                email: result.data.email || null,
                phone: result.data.phone || null,
                value: result.data.value ?? 0,
                status: result.data.status || 'NEW',
                assignedToEmail,
                assignedToName,
                priority: result.data.priority || 'MEDIUM',
                followUpAt: parsedFollowUp,
                notes: result.data.notes || null,
                ownerId: ctx.userId,
                companyName: ctx.tenantKey,
            },
        });

        prisma.leadActivity.create({
            data: {
                leadId: lead.id,
                companyName: ctx.tenantKey,
                type: 'CREATED',
                message: `Lead created in stage ${lead.status}.`,
                actorName: ctx.name || ctx.email,
            },
        }).catch(() => {});

        if (assignedToEmail) {
            prisma.teamMember.updateMany({
                where: { email: assignedToEmail, companyName: ctx.tenantKey },
                data: { leadsAssigned: { increment: 1 } },
            }).catch((e) => console.error(e));
        }

        sendProcessUpdateEmail({
            to: ctx.email,
            category: 'LEAD',
            title: `New Lead Captured: ${lead.name}`,
            description: `A new sales lead "${lead.name}" (${lead.company || 'Direct'}) was added.`,
            metaDetails: [
                { label: 'Lead Name', value: lead.name },
                { label: 'Company', value: lead.company || 'N/A' },
                { label: 'Deal Value', value: Number(lead.value).toLocaleString('en-US', { minimumFractionDigits: 2 }) },
                { label: 'Assigned To', value: lead.assignedToName || 'Unassigned' },
                { label: 'Pipeline Stage', value: lead.status },
            ],
            actionText: 'View in Sales Pipeline',
            actionUrl: `${getWebUrl()}/?view=leads`,
        }).catch((err) => console.error('[Email Notification Error]', err));

        return lead;
    });

    // UPDATE STATUS (tenant verified)
    server.patch('/leads/:id/status', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const parsed = statusSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Invalid pipeline stage' });
        }

        const existing = await prisma.lead.findFirst({ where: { id, ...tenantLeadWhere(ctx) } });
        if (!existing) return reply.code(404).send({ error: 'Lead not found' });

        const lead = await prisma.lead.update({
            where: { id },
            data: { status: parsed.data.status },
        });

        if (parsed.data.status !== existing.status) {
            prisma.leadActivity.create({
                data: {
                    leadId: id,
                    companyName: ctx.tenantKey,
                    type: 'STAGE',
                    message: `Moved from ${existing.status} → ${parsed.data.status}.`,
                    actorName: ctx.name || ctx.email,
                },
            }).catch(() => {});
        }

        // Only increment won stats when transitioning into WON for the first time
        if (parsed.data.status === 'WON' && existing.status !== 'WON' && lead.assignedToEmail) {
            prisma.teamMember.updateMany({
                where: { email: lead.assignedToEmail, companyName: ctx.tenantKey },
                data: {
                    dealsClosed: { increment: 1 },
                    revenueGenerated: { increment: lead.value || 0 },
                },
            }).catch((e) => console.error(e));
        }

        return lead;
    });

    // CONVERT TO PROJECT (transactional, prevents duplicate project creation on retry)
    server.post('/leads/:id/win', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const parsed = winLeadSchema.safeParse(request.body || {});
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid conversion data' });
        }

        const result = await prisma.$transaction(async (tx) => {
            const lead = await tx.lead.findFirst({ where: { id, ...tenantLeadWhere(ctx) } });
            if (!lead) return { error: 'NOT_FOUND' as const };

            // Atomic conditional update prevents concurrent duplicate project conversion
            const claimed = await tx.lead.updateMany({
                where: { id, status: { not: 'WON' }, ...tenantLeadWhere(ctx) },
                data: { status: 'WON' },
            });
            if (claimed.count === 0) return { error: 'ALREADY_WON' as const };

            await tx.leadActivity.create({
                data: {
                    leadId: id,
                    companyName: ctx.tenantKey,
                    type: 'WON',
                    message: 'Lead converted to active project.',
                    actorName: ctx.name || ctx.email,
                },
            });

            if (lead.assignedToEmail) {
                await tx.teamMember.updateMany({
                    where: { email: lead.assignedToEmail, companyName: ctx.tenantKey },
                    data: {
                        dealsClosed: { increment: 1 },
                        revenueGenerated: { increment: lead.value || 0 },
                    },
                });
            }

            const project = await tx.project.create({
                data: {
                    name: parsed.data.projectName || lead.name,
                    clientEmail: parsed.data.clientEmail || lead.email || null,
                    status: 'ACTIVE',
                    userId: ctx.userId,
                    companyName: ctx.tenantKey,
                },
            });

            return { lead, project };
        });

        if ('error' in result) {
            if (result.error === 'NOT_FOUND') return reply.code(404).send({ error: 'Lead not found' });
            return reply.code(409).send({ error: 'This lead has already been converted to a project.' });
        }

        sendProcessUpdateEmail({
            to: ctx.email,
            category: 'LEAD',
            title: `Deal Won: ${result.lead.name} converted to Project`,
            description: `Lead "${result.lead.name}" has been converted to active project "${result.project.name}".`,
            projectName: result.project.name,
            metaDetails: [
                { label: 'Client Email', value: result.project.clientEmail || 'Not set' },
                { label: 'Deal Value', value: Number(result.lead.value).toLocaleString('en-US', { minimumFractionDigits: 2 }) },
                { label: 'Project Status', value: result.project.status },
            ],
            actionText: 'Open Project',
            actionUrl: `${getWebUrl()}/projects/${result.project.id}`,
        }).catch((err) => console.error('[Email Notification Error]', err));

        return result.project;
    });

    // UPDATE LEAD (tenant verified)
    server.patch('/leads/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };
        const parsed = updateLeadSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid lead update' });
        }

        const existing = await prisma.lead.findFirst({ where: { id, ...tenantLeadWhere(ctx) } });
        if (!existing) return reply.code(404).send({ error: 'Lead not found' });

        return prisma.lead.update({
            where: { id },
            data: {
                ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
                ...(parsed.data.company !== undefined ? { company: parsed.data.company } : {}),
                ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
                ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
                ...(parsed.data.value !== undefined ? { value: parsed.data.value } : {}),
                ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
                ...(parsed.data.assignedToEmail !== undefined ? { assignedToEmail: parsed.data.assignedToEmail || null } : {}),
                ...(parsed.data.assignedToName !== undefined ? { assignedToName: parsed.data.assignedToName } : {}),
                ...(parsed.data.priority !== undefined ? { priority: parsed.data.priority } : {}),
                ...(parsed.data.followUpAt !== undefined
                    ? { followUpAt: parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : null }
                    : {}),
                ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
            },
        });
    });

    // DELETE LEAD (tenant verified)
    server.delete('/leads/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const { id } = request.params as { id: string };

        const existing = await prisma.lead.findFirst({ where: { id, ...tenantLeadWhere(ctx) } });
        if (!existing) return reply.code(404).send({ error: 'Lead not found' });

        await prisma.lead.delete({ where: { id } });
        return { success: true };
    });

    // Legacy hardcoded quote endpoint removed for multi-tenant safety
    server.post('/public/quote-request', async (_request, reply) => {
        return reply.code(410).send({
            error: 'This legacy public quote endpoint has been retired.',
        });
    });
}
