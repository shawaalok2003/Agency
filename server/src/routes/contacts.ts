import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';

const createContactSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(120),
    role: z.string().trim().max(80).optional().nullable(),
    company: z.string().trim().max(120).optional().nullable(),
    email: z.string().email('Valid email is required'),
    type: z.enum(['CLIENT', 'PARTNER', 'VENDOR']).default('CLIENT'),
});

const updateContactSchema = createContactSchema.partial();

export async function contactRoutes(server: FastifyInstance) {
    server.get('/contacts', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        return prisma.contact.findMany({
            where: {
                OR: [{ user: { companyName: ctx.tenantKey } }, { userId: ctx.userId }],
            },
            orderBy: { createdAt: 'desc' },
        });
    });

    server.post('/contacts', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const result = createContactSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid contact data' });
        }

        return prisma.contact.create({
            data: {
                name: result.data.name,
                role: result.data.role || null,
                company: result.data.company || null,
                email: result.data.email.toLowerCase().trim(),
                type: result.data.type,
                userId: ctx.userId,
            },
        });
    });

    server.patch('/contacts/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const { id } = request.params as { id: string };
        const ctx = getTenantContext((request as any).user);
        const parsed = updateContactSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid contact update' });
        }

        const existing = await prisma.contact.findFirst({
            where: { id, OR: [{ user: { companyName: ctx.tenantKey } }, { userId: ctx.userId }] },
        });
        if (!existing) return reply.code(404).send({ error: 'Contact not found' });

        return prisma.contact.update({
            where: { id },
            data: {
                ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
                ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
                ...(parsed.data.company !== undefined ? { company: parsed.data.company } : {}),
                ...(parsed.data.email !== undefined ? { email: parsed.data.email.toLowerCase().trim() } : {}),
                ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
            },
        });
    });

    server.delete('/contacts/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const { id } = request.params as { id: string };
        const ctx = getTenantContext((request as any).user);

        const existing = await prisma.contact.findFirst({
            where: { id, OR: [{ user: { companyName: ctx.tenantKey } }, { userId: ctx.userId }] },
        });
        if (!existing) return reply.code(404).send({ error: 'Contact not found' });

        await prisma.contact.delete({ where: { id } });
        return { success: true };
    });
}
