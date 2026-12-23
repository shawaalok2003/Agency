import type { Invoice, Payment, Project } from '@prisma/client';
import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { allocateNextInvoiceNumber, SUPPORTED_CURRENCIES } from '../utils/workspace';
import { sendProcessUpdateEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const createInvoiceSchema = z.object({
    currency: z.enum(SUPPORTED_CURRENCIES).optional(),
    projectId: z.string().min(1, 'projectId is required'),
    amount: z.coerce.number().positive('Amount must be greater than 0').max(100000000),
    status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE']).optional(),
    dueDate: z.string().optional().nullable(),
    stripePaymentLink: z.string().url('Payment link must be a valid URL').optional().or(z.literal('')).nullable(),
});

const updateInvoiceSchema = z.object({
    status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE']).optional(),
    amount: z.coerce.number().positive().max(100000000).optional(),
    dueDate: z.string().optional().nullable(),
    stripePaymentLink: z.string().url().optional().or(z.literal('')).nullable(),
});

const recordPaymentSchema = z.object({
    amount: z.coerce.number().positive('Payment amount must be greater than 0').max(100000000),
    transactionId: z.string().trim().max(120).optional(),
});

const tenantProjectWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [
        { companyName: ctx.tenantKey },
        { userId: ctx.userId },
    ],
});

const computeInvoiceBalance = (invoice: { amount: any; payments?: Array<{ amount: any; status: string }> }) => {
    const total = Number(invoice.amount || 0);
    const paid = (invoice.payments || [])
        .filter((p) => p.status === 'COMPLETED')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const balance = Math.max(0, Number((total - paid).toFixed(2)));
    return { total, paid: Number(paid.toFixed(2)), balance };
};

function deliveryError(project: Project) {
    if (!z.string().email().safeParse(project.clientEmail).success) return 'Add a valid client email to the project first.';
    if (project.clientTokenRevokedAt || (project.clientTokenExpiresAt && project.clientTokenExpiresAt <= new Date())) {
        return 'Renew the client portal link before sending an invoice.';
    }
}

async function notifyClient(project: Project, invoice: Invoice & { payments: Payment[] }) {
    try {
        const web = new URL(getWebUrl());
        const actionUrl = web.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(web.hostname)
            ? getWebUrl() + '/client/access/' + encodeURIComponent(project.clientAccessParam) + '#invoice-' + invoice.id
            : undefined;
        const currency = invoice.currency || (await prisma.workspaceSetting.findUnique({
            where: { companyName: project.companyName || 'ws-' + project.userId },
        }))?.currency || 'USD';
        const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency, currencyDisplay: 'code' });
        const { total, paid, balance } = computeInvoiceBalance(invoice);
        const due = invoice.dueDate?.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }) || 'Upon receipt';
        const result = await sendProcessUpdateEmail({
            to: project.clientEmail!,
            category: 'INVOICE',
            title: 'Invoice ' + (invoice.invoiceNumber || invoice.id.slice(0, 8)) + ' for ' + project.name,
            projectName: project.name,
            description: 'Balance due: ' + money.format(balance) + '. Due date: ' + due + '.',
            metaDetails: [
                { label: 'Invoice total', value: money.format(total) },
                { label: 'Paid', value: money.format(paid) },
                { label: 'Balance due', value: money.format(balance) },
                { label: 'Due date', value: due },
            ],
            actionText: 'View invoice in client portal',
            actionUrl,
        });
        if (!result.success) return 'failed';
        return actionUrl ? 'accepted' : 'accepted_without_link';
    } catch {
        return 'failed';
    }
}

export async function invoiceRoutes(server: FastifyInstance) {
    // GET ALL INVOICES (Admin Only, scoped to workspace)
    server.get('/invoices', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Invoices and billing are accessible only to workspace admins.' });
        }

        const invoices = await prisma.invoice.findMany({
            where: { project: tenantProjectWhere(ctx) },
            include: {
                project: { select: { id: true, name: true, clientEmail: true } },
                payments: { orderBy: { createdAt: 'desc' } },
            },
            orderBy: { createdAt: 'desc' },
        });

        return invoices.map((inv) => ({
            ...inv,
            ...computeInvoiceBalance(inv),
        }));
    });

    // CREATE INVOICE (Admin Only, tenant verified)
    server.post('/invoices', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can create invoices.' });
        }

        const result = createInvoiceSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid invoice data' });
        }

        const { projectId, amount, status, dueDate, stripePaymentLink } = result.data;
        const project = await prisma.project.findFirst({
            where: { id: projectId, ...tenantProjectWhere(ctx) },
        });
        if (!project) {
            return reply.code(404).send({ error: 'Project not found' });
        }

        if (status === 'SENT') {
            const error = deliveryError(project);
            if (error) return reply.code(400).send({ error });
        }
        const parsedDueDate = dueDate ? new Date(dueDate) : undefined;
        const invoice = await prisma.$transaction(async (tx) => {
            const allocated = await allocateNextInvoiceNumber(tx, ctx.tenantKey);
            return tx.invoice.create({
                data: {
                    projectId,
                    invoiceNumber: allocated.invoiceNumber,
                    currency: result.data.currency ?? allocated.currency,
                    taxLabel: allocated.taxLabel,
                    taxRate: allocated.taxRate,
                    amount,
                    status: status || 'DRAFT',
                    dueDate: parsedDueDate && !Number.isNaN(parsedDueDate.getTime()) ? parsedDueDate : undefined,
                    stripePaymentLink: stripePaymentLink || null,
                },
                include: {
                    project: { select: { id: true, name: true, clientEmail: true } },
                    payments: true,
                },
            });
        });

        const emailStatus = invoice.status === 'SENT' ? await notifyClient(project, invoice) : undefined;
        return { ...invoice, ...computeInvoiceBalance(invoice), emailStatus };
    });

    server.post('/invoices/:id/send', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) return reply.code(403).send({ error: 'Admin access required' });
        const { id } = request.params as { id: string };
        const where = { id, project: tenantProjectWhere(ctx) };
        const invoice = await prisma.invoice.findFirst({ where, include: { project: true, payments: true } });
        if (!invoice) return reply.code(404).send({ error: 'Invoice not found' });
        if (invoice.status === 'PAID') return reply.code(409).send({ error: 'Invoice already paid.' });
        const error = deliveryError(invoice.project);
        if (error) return reply.code(400).send({ error });
        if (invoice.status === 'DRAFT') {
            const published = await prisma.invoice.updateMany({ where: { ...where, status: 'DRAFT' }, data: { status: 'SENT' } });
            if (!published.count) return reply.code(409).send({ error: 'Invoice changed. Refresh and try again.' });
        }
        return { emailStatus: await notifyClient(invoice.project, invoice) };
    });

    // UPDATE INVOICE (Admin Only, tenant verified)
    server.patch('/invoices/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can update invoices.' });
        }

        const { id } = request.params as { id: string };
        const parsed = updateInvoiceSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid invoice update' });
        }

        const existing = await prisma.invoice.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Invoice not found' });
        }

        const parsedDueDate = parsed.data.dueDate === null
            ? null
            : parsed.data.dueDate
                ? new Date(parsed.data.dueDate)
                : undefined;

        const updated = await prisma.invoice.update({
            where: { id },
            data: {
                ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
                ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
                ...(parsed.data.stripePaymentLink !== undefined ? { stripePaymentLink: parsed.data.stripePaymentLink || null } : {}),
                ...(parsedDueDate !== undefined && (parsedDueDate === null || !Number.isNaN(parsedDueDate.getTime()))
                    ? { dueDate: parsedDueDate }
                    : {}),
                ...(parsed.data.status === 'PAID' ? { paidAt: new Date() } : {}),
            },
            include: {
                project: { select: { id: true, name: true, clientEmail: true } },
                payments: true,
            },
        });

        return { ...updated, ...computeInvoiceBalance(updated) };
    });

    // RECORD MANUAL PAYMENT (Admin Only, supports partial payments & idempotent transactionId)
    server.post('/invoices/:id/payments', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can record payments.' });
        }

        const { id } = request.params as { id: string };
        const parsed = recordPaymentSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid payment data' });
        }

        const txResult = await prisma.$transaction(async (tx) => {
            // Row lock prevents concurrent double-spend / overpayment races
            await tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${id} FOR UPDATE`;
            const invoice = await tx.invoice.findFirst({
                where: { id, project: tenantProjectWhere(ctx) },
                include: { project: true, payments: true },
            });
            if (!invoice) return { error: 'NOT_FOUND' as const };

            const txId = parsed.data.transactionId?.trim() || `PAY-${Date.now()}`;
            if (parsed.data.transactionId?.trim()) {
                const duplicate = invoice.payments.find((p) => p.transactionId === txId);
                if (duplicate) {
                    return { error: 'DUPLICATE' as const, payment: duplicate, invoice };
                }
            }

            const { balance } = computeInvoiceBalance(invoice);
            if (balance <= 0) {
                return { error: 'ALREADY_PAID' as const };
            }
            if (Number(parsed.data.amount.toFixed(2)) > balance) {
                return { error: 'OVERPAYMENT' as const, balance };
            }

            const payment = await tx.payment.create({
                data: {
                    invoiceId: id,
                    amount: parsed.data.amount,
                    transactionId: txId,
                    status: 'COMPLETED',
                },
            });

            const newBalance = Math.max(0, Number((balance - parsed.data.amount).toFixed(2)));
            const isFullyPaid = newBalance === 0;

            const updatedInvoice = await tx.invoice.update({
                where: { id },
                data: isFullyPaid
                    ? { status: 'PAID', paidAt: new Date() }
                    : { status: invoice.status === 'DRAFT' ? 'SENT' : invoice.status },
                include: {
                    project: { select: { id: true, name: true, clientEmail: true } },
                    payments: { orderBy: { createdAt: 'desc' } },
                },
            });

            return { payment, invoice: updatedInvoice, isFullyPaid };
        });

        if ('error' in txResult) {
            if (txResult.error === 'NOT_FOUND') return reply.code(404).send({ error: 'Invoice not found' });
            if (txResult.error === 'DUPLICATE') return { invoice: { ...txResult.invoice, ...computeInvoiceBalance(txResult.invoice) }, payment: txResult.payment, deduplicated: true };
            if (txResult.error === 'ALREADY_PAID') return reply.code(409).send({ error: 'This invoice is already paid in full.' });
            return reply.code(400).send({ error: `Payment exceeds remaining balance of ${(txResult.balance ?? 0).toFixed(2)}.` });
        }

        return {
            invoice: { ...txResult.invoice, ...computeInvoiceBalance(txResult.invoice) },
            payment: txResult.payment,
            isFullyPaid: txResult.isFullyPaid,
        };
    });

    // DELETE INVOICE (Admin Only, tenant verified, transactional)
    server.delete('/invoices/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can delete invoices.' });
        }

        const { id } = request.params as { id: string };
        const existing = await prisma.invoice.findFirst({
            where: { id, project: tenantProjectWhere(ctx) },
            select: { id: true },
        });
        if (!existing) {
            return reply.code(404).send({ error: 'Invoice not found' });
        }

        await prisma.$transaction([
            prisma.payment.deleteMany({ where: { invoiceId: id } }),
            prisma.invoice.delete({ where: { id } }),
        ]);

        return { success: true };
    });
}
