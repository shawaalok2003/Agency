import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext, isHttpUrl } from '../utils/auth';

const postMessageSchema = z.object({
    channel: z.string().trim().min(1).max(60).default('general'),
    content: z.string().trim().min(1, 'Message cannot be empty').max(4000),
    attachmentUrl: z.string().url().refine((u) => isHttpUrl(u), 'Only http(s) URLs are allowed').optional().or(z.literal('')).nullable(),
    recipientEmail: z.string().email().optional().nullable(),
});

export async function messageRoutes(server: FastifyInstance) {
    // GET /messages — strictly scoped to caller's workspace
    server.get('/messages', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const { channel, directWith } = request.query as { channel?: string; directWith?: string };

        let where: any = { companyName: ctx.tenantKey };
        if (directWith) {
            const target = directWith.toLowerCase().trim();
            where = {
                companyName: ctx.tenantKey,
                OR: [
                    { senderEmail: ctx.email, recipientEmail: target },
                    { senderEmail: target, recipientEmail: ctx.email },
                ],
            };
        } else {
            where.channel = channel || 'general';
            where.recipientEmail = null;
        }

        return prisma.teamMessage.findMany({
            where,
            orderBy: { createdAt: 'asc' },
            take: 150,
        });
    });

    // POST /messages
    server.post('/messages', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const result = postMessageSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid message' });
        }

        const { channel, content, attachmentUrl, recipientEmail } = result.data;
        const normalizedRecipient = recipientEmail ? recipientEmail.toLowerCase().trim() : null;

        const message = await prisma.teamMessage.create({
            data: {
                channel: normalizedRecipient ? 'direct' : channel,
                senderId: ctx.userId,
                senderName: ctx.name,
                senderEmail: ctx.email,
                senderRole: ctx.role,
                senderDepartment: ctx.department,
                recipientEmail: normalizedRecipient,
                content,
                attachmentUrl: attachmentUrl || null,
                companyName: ctx.tenantKey,
            },
        });

        return { success: true, message };
    });

    // GET /messages/team-directory — strictly scoped to caller's workspace
    server.get('/messages/team-directory', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);

        const [members, users] = await Promise.all([
            prisma.teamMember.findMany({
                where: { companyName: ctx.tenantKey },
                select: { id: true, name: true, email: true, role: true, department: true, status: true, avatarUrl: true },
            }),
            prisma.user.findMany({
                where: { companyName: ctx.tenantKey },
                select: { id: true, name: true, email: true, role: true, department: true },
            }),
        ]);

        const map = new Map<string, any>();
        users.forEach((u) =>
            map.set(u.email.toLowerCase(), {
                id: u.id,
                name: u.name,
                email: u.email,
                role: u.role,
                department: u.department,
                status: 'ACTIVE',
            })
        );
        members.forEach((m) => {
            const key = m.email.toLowerCase();
            if (!map.has(key)) map.set(key, m);
        });

        const channels = [
            { id: 'general', name: 'General Announcements', department: 'ALL' },
            { id: 'sales', name: 'Sales & Pipeline', department: 'SALES' },
            { id: 'operations', name: 'Operations & Delivery', department: 'OPERATIONS' },
            { id: 'dev-tech', name: 'Engineering', department: 'DEVELOPMENT' },
            { id: 'management', name: 'Leadership', department: 'MANAGEMENT' },
        ];

        return { channels, members: Array.from(map.values()) };
    });
}
