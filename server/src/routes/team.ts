import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext, isHttpUrl, sanitizeTeamMember } from '../utils/auth';

const createTeamSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(120),
    email: z.string().email('Valid email is required'),
    role: z.string().trim().min(1, 'Role is required').max(80),
    department: z.string().trim().min(1).max(60).default('SALES'),
    phone: z.string().trim().max(30).optional().nullable(),
    status: z.enum(['ACTIVE', 'INVITED', 'ON_LEAVE']).default('ACTIVE'),
    projectsCount: z.number().int().nonnegative().default(0),
    leadsAssigned: z.number().int().nonnegative().default(0),
    dealsClosed: z.number().int().nonnegative().default(0),
    revenueGenerated: z.number().nonnegative().default(0),
    rating: z.number().min(1).max(5).default(5.0),
    avatarUrl: z.string().url().refine((u) => isHttpUrl(u), 'Only http(s) URLs are allowed').optional().nullable(),
});

const updateTeamSchema = createTeamSchema.partial();

export async function teamRoutes(server: FastifyInstance) {
    // 1. List team members strictly scoped to caller's workspace
    server.get('/team', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const { department, search } = request.query as { department?: string; search?: string };

        // Non-admin team members only see their own profile
        if (!ctx.isAdmin) {
            const myProfile = await prisma.teamMember.findMany({
                where: { email: ctx.email, companyName: ctx.tenantKey },
            });
            return myProfile.map(sanitizeTeamMember);
        }

        const where: any = { companyName: ctx.tenantKey };
        if (department && department !== 'ALL') {
            where.department = department;
        }
        if (search && search.trim()) {
            const term = search.trim();
            where.OR = [
                { name: { contains: term, mode: 'insensitive' } },
                { email: { contains: term, mode: 'insensitive' } },
                { role: { contains: term, mode: 'insensitive' } },
            ];
        }

        const members = await prisma.teamMember.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });
        return members.map(sanitizeTeamMember);
    });

    // 2. Add or reactivate team member (Admin Only, scoped to workspace, no plaintext passwords)
    server.post('/team', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can manage team accounts.' });
        }

        const result = createTeamSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid team member data' });
        }

        const normalizedEmail = result.data.email.toLowerCase().trim();
        const existing = await prisma.teamMember.findUnique({ where: { email: normalizedEmail } });

        if (existing) {
            if (existing.companyName !== ctx.tenantKey) {
                return reply.code(409).send({ error: 'This email cannot be added to your workspace.' });
            }
            const updated = await prisma.teamMember.update({
                where: { email: normalizedEmail },
                data: {
                    ...result.data,
                    email: normalizedEmail,
                    companyName: ctx.tenantKey,
                    loginPassword: null,
                    status: 'ACTIVE',
                },
            });
            return sanitizeTeamMember(updated);
        }

        const member = await prisma.teamMember.create({
            data: {
                ...result.data,
                email: normalizedEmail,
                companyName: ctx.tenantKey,
                loginPassword: null,
            },
        });
        return sanitizeTeamMember(member);
    });

    // 3. Update team member (Admin Only, tenant verified)
    server.patch('/team/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can manage team details.' });
        }

        const { id } = request.params as { id: string };
        const result = updateTeamSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid input data' });
        }

        const existing = await prisma.teamMember.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!existing) {
            return reply.code(404).send({ error: 'Team member not found' });
        }

        const nextEmail = result.data.email?.toLowerCase().trim();
        if (nextEmail && nextEmail !== existing.email) {
            const emailTaken = await prisma.teamMember.findUnique({ where: { email: nextEmail } });
            if (emailTaken) {
                return reply.code(409).send({ error: 'Email already used by another team member' });
            }
        }

        const updated = await prisma.teamMember.update({
            where: { id },
            data: {
                ...result.data,
                ...(nextEmail ? { email: nextEmail } : {}),
                loginPassword: null,
            },
        });
        return sanitizeTeamMember(updated);
    });

    // 4. Delete team member (Admin Only, tenant verified, transactional)
    server.delete('/team/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can delete team accounts.' });
        }

        const { id } = request.params as { id: string };
        const existing = await prisma.teamMember.findFirst({ where: { id, companyName: ctx.tenantKey } });
        if (!existing) {
            return reply.code(404).send({ error: 'Team member not found' });
        }

        const memberEmail = existing.email.toLowerCase().trim();
        await prisma.$transaction(async (tx) => {
            await tx.teamMember.delete({ where: { id } });
            const userAccount = await tx.user.findFirst({
                where: { email: memberEmail, companyName: ctx.tenantKey },
            });
            if (userAccount && userAccount.id !== ctx.userId && userAccount.role !== 'OWNER') {
                await tx.project.updateMany({ where: { userId: userAccount.id }, data: { userId: ctx.userId } });
                await tx.lead.updateMany({ where: { ownerId: userAccount.id }, data: { ownerId: ctx.userId } });
                await tx.contact.deleteMany({ where: { userId: userAccount.id } });
                await tx.dailyReport.deleteMany({ where: { userId: userAccount.id } });
                await tx.checkIn.deleteMany({ where: { userId: userAccount.id } });
                await tx.teamMessage.deleteMany({
                    where: {
                        companyName: ctx.tenantKey,
                        OR: [{ senderEmail: userAccount.email }, { recipientEmail: userAccount.email }],
                    },
                });
                await tx.user.delete({ where: { id: userAccount.id } });
            }
        });

        return { success: true, message: `Team member ${existing.name} removed from workspace` };
    });

    // 5. Team Workspace Analytics (Admin Only, strictly scoped to workspace)
    server.get('/team/stats', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can view team analytics.' });
        }

        const members = await prisma.teamMember.findMany({
            where: { companyName: ctx.tenantKey },
            select: {
                department: true,
                status: true,
                leadsAssigned: true,
                dealsClosed: true,
                revenueGenerated: true,
            },
        });

        const totalMembers = members.length;
        const salesReps = members.filter((m) => (m.department || '').toUpperCase() === 'SALES');
        const activeMembers = members.filter((m) => m.status === 'ACTIVE').length;
        const totalLeadsAssigned = members.reduce((sum, m) => sum + (m.leadsAssigned || 0), 0);
        const totalDealsClosed = members.reduce((sum, m) => sum + (m.dealsClosed || 0), 0);
        const totalRevenueGenerated = members.reduce(
            (sum, m) => sum + (parseFloat(m.revenueGenerated?.toString() || '0') || 0),
            0
        );

        return {
            totalMembers,
            activeMembers,
            salesTeamCount: salesReps.length,
            totalLeadsAssigned,
            totalDealsClosed,
            totalRevenueGenerated,
        };
    });
}
