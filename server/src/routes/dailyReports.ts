import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext, isHttpUrl } from '../utils/auth';

const createDailyReportSchema = z.object({
    tasksCompleted: z.string().trim().min(2, 'Please specify tasks completed today').max(4000),
    callsMade: z.coerce.number().int().min(0).max(10000).default(0),
    meetingsBooked: z.coerce.number().int().min(0).max(1000).default(0),
    leadsContacted: z.coerce.number().int().min(0).max(10000).default(0),
    dealsClosedValue: z.coerce.number().min(0).max(100000000).default(0),
    blockers: z.string().max(2000).optional().nullable(),
    proofUrl: z.string().url().refine((u) => isHttpUrl(u), 'Only http(s) URLs are allowed').optional().or(z.literal('')).nullable(),
    date: z.string().optional(),
});

const updateDailyReportSchema = z.object({
    status: z.enum(['SUBMITTED', 'REVIEWED', 'ACKNOWLEDGED', 'NEEDS_FOLLOWUP']).optional(),
    adminFeedback: z.string().max(2000).optional().nullable(),
});

export async function dailyReportRoutes(server: FastifyInstance) {
    // GET /daily-reports — strictly scoped to caller's workspace
    server.get('/daily-reports', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const { department, userEmail, date } = request.query as {
            department?: string;
            userEmail?: string;
            date?: string;
        };

        const where: any = {
            user: { companyName: ctx.tenantKey },
        };
        if (!ctx.isAdmin) {
            where.userId = ctx.userId;
        } else {
            if (department) where.department = department;
            if (userEmail) where.userEmail = userEmail.toLowerCase().trim();
        }

        if (date) {
            const startOfDay = new Date(date);
            if (!Number.isNaN(startOfDay.getTime())) {
                startOfDay.setHours(0, 0, 0, 0);
                const endOfDay = new Date(startOfDay);
                endOfDay.setHours(23, 59, 59, 999);
                where.date = { gte: startOfDay, lte: endOfDay };
            }
        }

        return prisma.dailyReport.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
    });

    // POST /daily-reports
    server.post('/daily-reports', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const result = createDailyReportSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid input data' });
        }

        const data = result.data;
        const parsedDate = data.date ? new Date(data.date) : new Date();
        const reportDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

        const report = await prisma.dailyReport.create({
            data: {
                userId: ctx.userId,
                userName: ctx.name,
                userEmail: ctx.email,
                userRole: ctx.role,
                department: ctx.department,
                date: reportDate,
                tasksCompleted: data.tasksCompleted,
                callsMade: data.callsMade,
                meetingsBooked: data.meetingsBooked,
                leadsContacted: data.leadsContacted,
                dealsClosedValue: data.dealsClosedValue,
                blockers: data.blockers || null,
                proofUrl: data.proofUrl || null,
                status: 'SUBMITTED',
            },
        });

        await prisma.teamMember.updateMany({
            where: { email: ctx.email, companyName: ctx.tenantKey },
            data: {
                dealsClosed: { increment: data.dealsClosedValue > 0 ? 1 : 0 },
                revenueGenerated: { increment: data.dealsClosedValue },
            },
        }).catch(() => {});

        return {
            success: true,
            message: 'Daily report submitted successfully.',
            report,
        };
    });

    // PATCH /daily-reports/:id — Admin only, tenant verified
    server.patch('/daily-reports/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Only workspace admins can review daily reports.' });
        }

        const { id } = request.params as { id: string };
        const parsed = updateDailyReportSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid review update' });
        }

        const existing = await prisma.dailyReport.findFirst({
            where: { id, user: { companyName: ctx.tenantKey } },
            select: { id: true },
        });
        if (!existing) return reply.code(404).send({ error: 'Daily report not found' });

        const updated = await prisma.dailyReport.update({
            where: { id },
            data: {
                ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
                ...(parsed.data.adminFeedback !== undefined ? { adminFeedback: parsed.data.adminFeedback } : {}),
            },
        });

        return { success: true, report: updated };
    });

    // GET /daily-reports/stats — strictly scoped to caller's workspace
    server.get('/daily-reports/stats', { preHandler: [authenticate] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const where: any = {
            user: { companyName: ctx.tenantKey },
            ...(!ctx.isAdmin ? { userId: ctx.userId } : {}),
        };

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [agg, todayCount] = await Promise.all([
            prisma.dailyReport.aggregate({
                where,
                _count: { _all: true },
                _sum: {
                    callsMade: true,
                    meetingsBooked: true,
                    leadsContacted: true,
                    dealsClosedValue: true,
                },
            }),
            prisma.dailyReport.count({
                where: { ...where, createdAt: { gte: today } },
            }),
        ]);

        return {
            totalReports: agg._count._all,
            todaySubmissions: todayCount,
            totalCalls: agg._sum.callsMade || 0,
            totalMeetings: agg._sum.meetingsBooked || 0,
            totalLeadsContacted: agg._sum.leadsContacted || 0,
            totalDealsValue: Number(agg._sum.dealsClosedValue || 0),
        };
    });
}
