import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { createRateLimiter } from '../utils/rateLimit';

const aiRateLimit = createRateLimiter({
    name: 'ai',
    max: 20,
    windowMs: 60 * 1000,
    keyGenerator: (req) => ((req as any).user?.id as string) || req.ip || 'unknown',
});

const tenantProjectWhere = (ctx: ReturnType<typeof getTenantContext>) => ({
    OR: [{ companyName: ctx.tenantKey }, { userId: ctx.userId }],
});

type AiProvider = 'gemini' | 'openai' | 'smart_engine';

function getProvider(): AiProvider {
    if (process.env.GEMINI_API_KEY) return 'gemini';
    if (process.env.OPENAI_API_KEY) return 'openai';
    return 'smart_engine';
}

async function callLlmJson(systemPrompt: string, userPrompt: string): Promise<{ data: any; mode: AiProvider } | null> {
    const provider = getProvider();
    try {
        if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
            const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
                {
                    method: 'POST',
                    signal: AbortSignal.timeout(15000),
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: `${systemPrompt} Respond ONLY with valid JSON.` }] },
                        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
                        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
                    }),
                }
            );
            if (!res.ok) return null;
            const json = (await res.json()) as any;
            const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) return null;
            return { data: JSON.parse(text), mode: 'gemini' };
        }
        if (provider === 'openai' && process.env.OPENAI_API_KEY) {
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                signal: AbortSignal.timeout(15000),
                headers: {
                    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    response_format: { type: 'json_object' },
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt },
                    ],
                }),
            });
            if (!res.ok) return null;
            const json = (await res.json()) as any;
            const text = json?.choices?.[0]?.message?.content;
            if (!text) return null;
            return { data: JSON.parse(text), mode: 'openai' };
        }
    } catch {
        return null;
    }
    return null;
}

export async function aiRoutes(server: FastifyInstance) {
    server.get('/ai/status', { preHandler: [authenticate] }, async () => {
        const provider = getProvider();
        return {
            provider,
            externalLlmConnected: provider !== 'smart_engine',
            label:
                provider === 'gemini'
                    ? 'Gemini 2.0 Flash'
                    : provider === 'openai'
                    ? 'OpenAI GPT-4o mini'
                    : 'Built-in Smart Engine (no API key required; set GEMINI_API_KEY or OPENAI_API_KEY for LLM generation)',
        };
    });

    // 1. AI Proposal Generator
    server.post('/ai/proposal', { preHandler: [authenticate, aiRateLimit] }, async (request, reply) => {
        const schema = z.object({
            brief: z.string().trim().min(5).max(3000),
            clientName: z.string().trim().max(120).optional(),
            budget: z.coerce.number().min(0).optional(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Provide a short project brief (5+ chars).' });

        const llm = await callLlmJson(
            'You are a senior agency strategist. Return JSON: { title, summary, deliverables: [{title, cost}], exclusions: [string], depositPercent: number }.',
            `Client: ${parsed.data.clientName || 'Client'}\nTarget budget: ${parsed.data.budget || 'Not specified'}\nBrief: ${parsed.data.brief}`
        );
        if (llm) return { mode: llm.mode, ...llm.data };

        const budget = parsed.data.budget && parsed.data.budget > 0 ? parsed.data.budget : 50000;
        const client = parsed.data.clientName || 'Client';
        return {
            mode: 'smart_engine',
            title: `${client} — Project Proposal & SOW`,
            summary: `Proposal based on your brief: "${parsed.data.brief.slice(0, 220)}". Execution follows a milestone-based delivery cadence with client sign-off at each stage and strict change-request tracking.`,
            deliverables: [
                { title: 'Discovery, Requirements & Technical Architecture', cost: Math.round(budget * 0.15) },
                { title: 'UI/UX Design & Interactive Prototype', cost: Math.round(budget * 0.25) },
                { title: 'Core Build, Integrations & QA Testing', cost: Math.round(budget * 0.45) },
                { title: 'Deployment, Handover & Documentation', cost: Math.round(budget * 0.15) },
            ],
            exclusions: [
                'Third-party SaaS subscriptions, hosting, and domain renewals',
                'Paid stock photography, licensed fonts, or external copywriting',
                'Out-of-scope features requested after Scope v1 sign-off (handled via Change Request)',
            ],
            depositPercent: 50,
        };
    });

    // 2. AI Project Scope Generator
    server.post('/ai/scope', { preHandler: [authenticate, aiRateLimit] }, async (request, reply) => {
        const schema = z.object({
            brief: z.string().trim().min(5).max(3000),
            totalBudget: z.coerce.number().min(0).optional(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Provide a project brief (5+ chars).' });

        const llm = await callLlmJson(
            'You are a software agency project architect. Return JSON: { summary, items: [{ kind: "DELIVERABLE"|"EXCLUSION"|"ASSUMPTION", title, milestone, cost }] }.',
            `Budget: ${parsed.data.totalBudget || 'Unspecified'}\nBrief: ${parsed.data.brief}`
        );
        if (llm) return { mode: llm.mode, ...llm.data };

        const budget = parsed.data.totalBudget && parsed.data.totalBudget > 0 ? parsed.data.totalBudget : 40000;
        return {
            mode: 'smart_engine',
            summary: `Structured scope baseline generated for: "${parsed.data.brief.slice(0, 180)}".`,
            items: [
                { kind: 'DELIVERABLE', title: 'Kickoff & Signed Functional Specification', milestone: 'Week 1', cost: Math.round(budget * 0.15) },
                { kind: 'DELIVERABLE', title: 'Design System & Screen Mockups', milestone: 'Week 2', cost: Math.round(budget * 0.25) },
                { kind: 'DELIVERABLE', title: 'Implementation & API Integration', milestone: 'Week 3–4', cost: Math.round(budget * 0.45) },
                { kind: 'DELIVERABLE', title: 'QA, UAT Sign-off & Production Launch', milestone: 'Week 5', cost: Math.round(budget * 0.15) },
                { kind: 'EXCLUSION', title: 'Post-launch retainer maintenance beyond 14-day bug warranty', milestone: '', cost: 0 },
                { kind: 'EXCLUSION', title: 'Additional revision rounds beyond 2 rounds per deliverable', milestone: '', cost: 0 },
                { kind: 'ASSUMPTION', title: 'Client provides brand assets and feedback within 2 business days', milestone: '', cost: 0 },
            ],
        };
    });

    // 3. Automatic Meeting Summaries
    server.post('/ai/meeting-summary', { preHandler: [authenticate, aiRateLimit] }, async (request, reply) => {
        const schema = z.object({ notes: z.string().trim().min(10).max(12000) });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Paste at least a sentence of meeting notes.' });

        const llm = await callLlmJson(
            'Summarize client meeting notes. Return JSON: { summary, decisions: [string], actionItems: [string], risks: [string] }.',
            parsed.data.notes
        );
        if (llm) return { mode: llm.mode, ...llm.data };

        const lines = parsed.data.notes
            .split(/[\n.!?]+/)
            .map((l) => l.trim())
            .filter((l) => l.length > 8);
        const actionItems = lines.filter((l) => /\b(will|todo|action|need to|send|share|prepare|follow up|fix|review|update|build)\b/i.test(l)).slice(0, 6);
        const decisions = lines.filter((l) => /\b(decided|agreed|approved|confirmed|finalize|locked|chosen)\b/i.test(l)).slice(0, 5);
        const risks = lines.filter((l) => /\b(risk|delay|blocker|blocked|waiting|issue|concern|budget|urgent)\b/i.test(l)).slice(0, 4);

        return {
            mode: 'smart_engine',
            summary: lines.slice(0, 2).join('. ') + (lines.length ? '.' : ''),
            decisions: decisions.length ? decisions : ['No explicit decisions detected — confirm sign-offs in Scope tab.'],
            actionItems: actionItems.length ? actionItems : lines.slice(0, 3),
            risks,
        };
    });

    // 4. AI Task Assignment Suggestions (uses REAL workspace team workload & leaves)
    server.post('/ai/suggest-assignee', { preHandler: [authenticate, aiRateLimit] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const schema = z.object({ taskTitle: z.string().trim().min(2).max(200) });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'Enter a task title.' });

        const now = new Date();
        const [members, tasks, leaves] = await Promise.all([
            prisma.teamMember.findMany({ where: { companyName: ctx.tenantKey } }),
            prisma.task.findMany({ where: { project: tenantProjectWhere(ctx), status: { not: 'DONE' } } }),
            prisma.leaveRequest.findMany({
                where: { companyName: ctx.tenantKey, status: 'APPROVED', startDate: { lte: now }, endDate: { gte: now } },
            }),
        ]);
        const leaveSet = new Set(leaves.map((l) => l.userEmail.toLowerCase()));
        const title = parsed.data.taskTitle.toLowerCase();

        const preferredDept =
            /\b(design|ui|ux|figma|logo|brand|wireframe|banner)\b/.test(title) ? 'DESIGN' :
            /\b(api|bug|deploy|backend|frontend|database|code|fix|auth|test|dev)\b/.test(title) ? 'DEVELOPMENT' :
            /\b(lead|proposal|quote|client|call|pitch|sales|deal|invoice)\b/.test(title) ? 'SALES' : 'OPERATIONS';

        const scored = members.map((m) => {
            const dept = (m.department || '').toUpperCase();
            const mName = m.name.trim().toLowerCase();
            const mEmail = m.email.trim().toLowerCase();
            const openCount = tasks.filter((t) => {
                const a = (t.assignee || '').trim().toLowerCase();
                return Boolean(a) && (a === mName || a === mEmail);
            }).length;
            const onLeave = leaveSet.has(mEmail) || m.status === 'ON_LEAVE';
            let score = 50;
            const reasons: string[] = [];
            if (dept.includes(preferredDept) || (preferredDept === 'DEVELOPMENT' && (dept.includes('TECH') || dept.includes('DEVELOPER') || dept.includes('ENG')))) {
                score += 35;
                reasons.push(`Department match (${m.department})`);
            }
            score -= openCount * 6;
            reasons.push(`${openCount} open task${openCount === 1 ? '' : 's'}`);
            if (onLeave) {
                score -= 60;
                reasons.push('Currently on approved leave');
            }
            score = Math.max(0, Math.min(100, score));
            return { id: m.id, name: m.name, email: m.email, department: m.department, score, onLeave, openTasks: openCount, reasons };
        }).sort((a, b) => b.score - a.score);

        return { mode: 'smart_engine', detectedCategory: preferredDept, suggestions: scored.slice(0, 5) };
    });

    // 5. Project Delay Predictions (real live risk scoring from DB!)
    server.get('/ai/delay-risk', { preHandler: [authenticate, aiRateLimit] }, async (request) => {
        const ctx = getTenantContext((request as any).user);
        const now = new Date();
        const projects = await prisma.project.findMany({
            where: { ...tenantProjectWhere(ctx), status: 'ACTIVE' },
            include: {
                tasks: true,
                scopes: { orderBy: { version: 'desc' }, take: 1 },
                timeEntries: true,
            },
        });

        const startOfToday = new Date();
        startOfToday.setUTCHours(0, 0, 0, 0);

        const predictions = projects.map((p) => {
            const openTasks = p.tasks.filter((t) => t.status !== 'DONE');
            const overdue = openTasks.filter((t) => t.dueDate && new Date(t.dueDate) < startOfToday);
            const doneMap = new Set(p.tasks.filter((t) => t.status === 'DONE').map((t) => t.id));
            const blocked = openTasks.filter((t) => t.dependsOnTaskId && !doneMap.has(t.dependsOnTaskId));
            const budget = Number(p.scopes[0]?.price || 0);
            const laborCost = p.timeEntries.reduce((s, e) => s + (e.durationSeconds / 3600) * Number(e.hourlyRate || 0), 0);
            const burnPct = budget > 0 ? Math.round((laborCost / budget) * 100) : 0;
            const completionPct = p.tasks.length > 0 ? Math.round(((p.tasks.length - openTasks.length) / p.tasks.length) * 100) : 0;

            let riskScore = 0;
            const factors: string[] = [];
            if (p.targetEndDate && new Date(p.targetEndDate) < startOfToday) {
                riskScore += 40;
                factors.push('Project target end date has passed');
            }
            if (overdue.length > 0) {
                riskScore += Math.min(50, overdue.length * 18);
                factors.push(`${overdue.length} overdue task${overdue.length === 1 ? '' : 's'}`);
            }
            if (blocked.length > 0) {
                riskScore += Math.min(25, blocked.length * 12);
                factors.push(`${blocked.length} task${blocked.length === 1 ? '' : 's'} waiting on dependencies`);
            }
            if (budget > 0 && ((burnPct >= 80 && completionPct < 75) || (burnPct >= 100 && completionPct < 100))) {
                riskScore += 30;
                factors.push(`Budget burn ${burnPct}% vs ${completionPct}% task completion`);
            }
            if (p.tasks.length === 0) {
                riskScore += 10;
                factors.push('No milestone tasks planned yet');
            }
            riskScore = Math.min(100, riskScore);
            const level = riskScore >= 60 ? 'HIGH' : riskScore >= 30 ? 'MEDIUM' : 'LOW';
            return {
                projectId: p.id,
                projectName: p.name,
                riskScore,
                level,
                completionPct,
                budgetBurnPct: burnPct,
                overdueTasks: overdue.length,
                blockedTasks: blocked.length,
                factors: factors.length ? factors : ['On track — no active risk flags'],
            };
        }).sort((a, b) => b.riskScore - a.riskScore);

        return { mode: 'smart_engine', predictions };
    });

    // 6. Automated Client Progress Update Draft
    server.post('/ai/client-update', { preHandler: [authenticate, aiRateLimit] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const schema = z.object({ projectId: z.string().min(1) });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) return reply.code(400).send({ error: 'projectId is required' });

        const project = await prisma.project.findFirst({
            where: { id: parsed.data.projectId, ...tenantProjectWhere(ctx) },
            include: { tasks: true, changeRequests: true, deliverables: { include: { approvals: true } } },
        });
        if (!project) return reply.code(404).send({ error: 'Project not found' });

        const completed = project.tasks.filter((t) => t.status === 'DONE').slice(0, 8);
        const inProgress = project.tasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'REVIEW' || t.status === 'TODO').slice(0, 6);
        const pendingCRs = project.changeRequests.filter((c) => c.status === 'PENDING');
        const total = project.tasks.length;
        const pct = total > 0 ? Math.round((project.tasks.filter((t) => t.status === 'DONE').length / total) * 100) : 0;

        const fallbackSubject = `Weekly Progress Update: ${project.name} (${pct}% complete)`;
        const fallbackBody = [
            `Hi there,`,
            ``,
            `Here is your latest progress update for **${project.name}** (${pct}% of tracked tasks completed).`,
            ``,
            `Completed:`,
            ...(completed.length ? completed.map((t) => `- ${t.title}`) : ['- Project kickoff and setup in progress']),
            ``,
            `Up Next:`,
            ...(inProgress.length ? inProgress.map((t) => `- ${t.title}${t.dueDate ? ` (due ${new Date(t.dueDate).toLocaleDateString()})` : ''}`) : ['- Final QA and handover']),
            ...(pendingCRs.length ? [``, `Pending Your Approval:`, ...pendingCRs.map((c) => `- Change Request: ${c.title}`)] : []),
            ``,
            `You can review deliverables and approve milestones anytime in your ScopeSync Client Portal.`,
            ``,
            `Best regards,`,
            `${ctx.name || ctx.tenantKey}`,
        ].join('\n');

        return {
            mode: 'smart_engine',
            subject: fallbackSubject,
            body: fallbackBody,
            completionPct: pct,
            clientEmail: project.clientEmail,
        };
    });
}
