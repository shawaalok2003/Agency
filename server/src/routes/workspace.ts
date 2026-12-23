import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { getOrCreateWorkspaceSetting, formatInvoiceNumber, SUPPORTED_CURRENCIES } from '../utils/workspace';
import { getS3Config } from '../utils/s3Presign';

const updateSettingsSchema = z.object({
    displayName: z.string().trim().min(1).max(120).optional(),
    logoUrl: z.string().url('Logo URL must be a valid URL').refine((u) => /^https?:\/\//i.test(u), 'Only http(s) URLs allowed').optional().or(z.literal('')).nullable(),
    brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Brand color must be a 6-digit hex color like #2563EB').optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).optional(),
    taxLabel: z.string().trim().min(1).max(30).optional(),
    taxRate: z.coerce.number().min(0).max(50).optional(),
    invoicePrefix: z.string().trim().regex(/^[A-Za-z0-9-]{1,10}$/, 'Prefix must be 1-10 letters, numbers, or dashes').optional(),
    gstin: z.string().trim().max(20).optional().or(z.literal('')).nullable(),
    upiId: z.string().trim().regex(/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/, 'Invalid UPI ID format (e.g. name@upi)').max(100).optional().or(z.literal('')).nullable(),
    upiPayeeName: z.string().trim().max(100).optional().or(z.literal('')).nullable(),
});

export async function workspaceRoutes(server: FastifyInstance) {
    // Get current workspace settings (available to all authenticated workspace members for formatting)
    server.get('/workspace/settings', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const setting = await getOrCreateWorkspaceSetting(ctx.tenantKey, ctx.tenantKey);
        return {
            ...setting,
            taxRate: Number(setting.taxRate || 0),
            nextInvoicePreview: formatInvoiceNumber(setting.invoicePrefix, setting.nextInvoiceSeq),
            uploadsConfigured: Boolean(getS3Config()),
        };
    });

    // Update workspace settings (Admin / Owner only)
    server.patch('/workspace/settings', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Only workspace admins can update workspace settings.' });
        }

        const parsed = updateSettingsSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid workspace settings' });
        }

        const data = parsed.data;
        const setting = await prisma.workspaceSetting.upsert({
            where: { companyName: ctx.tenantKey },
            create: {
                companyName: ctx.tenantKey,
                displayName: data.displayName || ctx.tenantKey,
                logoUrl: data.logoUrl || null,
                brandColor: data.brandColor || '#2563EB',
                currency: data.currency || 'USD',
                taxLabel: data.taxLabel || 'Tax',
                taxRate: data.taxRate ?? 0,
                invoicePrefix: (data.invoicePrefix || 'INV').toUpperCase(),
                nextInvoiceSeq: 1,
                gstin: data.gstin || null,
                upiId: data.upiId || null,
                upiPayeeName: data.upiPayeeName || null,
            },
            update: {
                ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
                ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl || null } : {}),
                ...(data.brandColor !== undefined ? { brandColor: data.brandColor } : {}),
                ...(data.currency !== undefined ? { currency: data.currency } : {}),
                ...(data.taxLabel !== undefined ? { taxLabel: data.taxLabel } : {}),
                ...(data.taxRate !== undefined ? { taxRate: data.taxRate } : {}),
                ...(data.invoicePrefix !== undefined ? { invoicePrefix: data.invoicePrefix.toUpperCase() } : {}),
                ...(data.gstin !== undefined ? { gstin: data.gstin || null } : {}),
                ...(data.upiId !== undefined ? { upiId: data.upiId || null } : {}),
                ...(data.upiPayeeName !== undefined ? { upiPayeeName: data.upiPayeeName || null } : {}),
            },
        });

        return {
            ...setting,
            taxRate: Number(setting.taxRate || 0),
            nextInvoicePreview: formatInvoiceNumber(setting.invoicePrefix, setting.nextInvoiceSeq),
            uploadsConfigured: Boolean(getS3Config()),
        };
    });
}
