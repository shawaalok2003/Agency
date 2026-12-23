import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';

const checkInSchema = z.object({
    notes: z.string().max(1000).optional(),
});

export async function checkInRoutes(server: FastifyInstance) {
    server.post('/checkin', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const existingActive = await prisma.checkIn.findFirst({
            where: {
                userId: ctx.userId,
                companyName: ctx.tenantKey,
                status: 'CHECKED_IN',
                checkOutAt: null,
            },
            orderBy: { checkInAt: 'desc' },
        });

        if (existingActive) {
            return { success: true, message: 'Already checked in', checkIn: existingActive };
        }

        const parsed = checkInSchema.safeParse(request.body || {});
        const checkIn = await prisma.checkIn.create({
            data: {
                userId: ctx.userId,
                userName: ctx.name,
                userEmail: ctx.email,
                department: ctx.department,
                companyName: ctx.tenantKey,
                status: 'CHECKED_IN',
                checkInAt: new Date(),
                notes: parsed.success ? parsed.data.notes || null : null,
            },
        });

        await prisma.teamMember.updateMany({
            where: { email: ctx.email, companyName: ctx.tenantKey },
            data: { status: 'ACTIVE' },
        }).catch(() => {});

        return { success: true, message: 'Checked in successfully', checkIn };
    });

    server.post('/checkout', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const activeCheckIn = await prisma.checkIn.findFirst({
            where: {
                userId: ctx.userId,
                companyName: ctx.tenantKey,
                status: 'CHECKED_IN',
                checkOutAt: null,
            },
            orderBy: { checkInAt: 'desc' },
        });

        if (!activeCheckIn) {
            return reply.code(400).send({ error: 'No active check-in session found for today' });
        }

        const updated = await prisma.checkIn.update({
            where: { id: activeCheckIn.id },
            data: { status: 'CHECKED_OUT', checkOutAt: new Date() },
        });

        return { success: true, message: 'Checked out successfully', checkIn: updated };
    });

    server.get('/checkin/my-status', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const [sessions, openSession] = await Promise.all([
            prisma.checkIn.findMany({
                where: { userId: ctx.userId, checkInAt: { gte: todayStart } },
                orderBy: { checkInAt: 'desc' },
            }),
            prisma.checkIn.findFirst({
                where: { userId: ctx.userId, companyName: ctx.tenantKey, status: 'CHECKED_IN', checkOutAt: null },
                orderBy: { checkInAt: 'desc' },
            }),
        ]);

        const activeSession = openSession || null;
        return { isCheckedIn: Boolean(activeSession), activeSession, historyToday: sessions };
    });

    server.get('/checkin/company-today', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access restricted: Only workspace admins can view team attendance.' });
        }

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const [checkIns, allMembers] = await Promise.all([
            prisma.checkIn.findMany({
                where: { companyName: ctx.tenantKey, checkInAt: { gte: todayStart } },
                orderBy: { checkInAt: 'desc' },
            }),
            prisma.teamMember.findMany({
                where: { companyName: ctx.tenantKey },
                select: { id: true, name: true, email: true, role: true, department: true, status: true },
            }),
        ]);

        const activeCheckIns = checkIns.filter((c) => c.status === 'CHECKED_IN' && !c.checkOutAt);
        const attendanceRoster = allMembers.map((member) => {
            const memberEmail = member.email.toLowerCase();
            const memberCheckIns = checkIns.filter((c) => c.userEmail.toLowerCase() === memberEmail);
            const active = memberCheckIns.find((c) => c.status === 'CHECKED_IN' && !c.checkOutAt);
            const latest = memberCheckIns[0];

            return {
                memberId: member.id,
                name: member.name,
                email: member.email,
                role: member.role,
                department: member.department || 'SALES',
                isOnDuty: Boolean(active),
                checkInAt: latest?.checkInAt || null,
                checkOutAt: latest?.checkOutAt || null,
                status: active ? 'ONLINE' : latest?.status === 'CHECKED_OUT' ? 'CHECKED_OUT' : 'NOT_CHECKED_IN',
            };
        });

        return {
            totalMembers: allMembers.length,
            onDutyCount: activeCheckIns.length,
            records: checkIns,
            roster: attendanceRoster,
        };
    });
}
