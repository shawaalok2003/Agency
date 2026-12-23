import 'dotenv/config';
import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

import { authRoutes } from './routes/auth';
import { projectRoutes } from './routes/projects';
import { deliverableRoutes } from './routes/deliverables';
import { scopeRoutes } from './routes/scopes';
import { leadRoutes } from './routes/leads';
import { contactRoutes } from './routes/contacts';
import { teamRoutes } from './routes/team';
import { taskRoutes } from './routes/tasks';
import { invoiceRoutes } from './routes/invoices';
import { dailyReportRoutes } from './routes/dailyReports';
import { messageRoutes } from './routes/messages';
import { checkInRoutes } from './routes/checkins';
import { workspaceRoutes } from './routes/workspace';
import { uploadRoutes } from './routes/uploads';
import { proposalRoutes } from './routes/proposals';
import { timeEntryRoutes } from './routes/timeEntries';
import { integrationRoutes } from './routes/integrations';
import { agencyOpsRoutes } from './routes/agencyOps';
import { aiRoutes } from './routes/ai';
import { sendOtpEmail } from './services/emailService';
import { authenticate, getTenantContext } from './utils/auth';

const getAllowedOrigins = (): Set<string> => {
    const origins = new Set<string>([
        'https://scopesync.buildsteadstudio.com',
        'https://buildsteadstudio.com',
    ]);
    if (process.env.WEB_URL) {
        origins.add(process.env.WEB_URL.trim().replace(/\/+$/, ''));
    }
    if (process.env.ALLOWED_ORIGINS) {
        for (const o of process.env.ALLOWED_ORIGINS.split(',')) {
            const trimmed = o.trim().replace(/\/+$/, '');
            if (trimmed) origins.add(trimmed);
        }
    }
    if (process.env.NODE_ENV !== 'production') {
        origins.add('http://localhost:3000');
        origins.add('http://127.0.0.1:3000');
    }
    return origins;
};

const buildServer = async () => {
    const isProd = process.env.NODE_ENV === 'production';
    const server = Fastify({
        trustProxy: true,
        logger: isProd ? { level: 'warn' } : true,
        bodyLimit: 1024 * 1024, // 1 MB JSON payload limit
        rewriteUrl: (req) => {
            let url = req.url ? req.url.replace(/\/{2,}/g, '/') : '/';
            if (url.startsWith('/api/')) {
                url = url.slice(4);
            } else if (url === '/api') {
                url = '/';
            }
            return url;
        },
    });

    const allowedOrigins = getAllowedOrigins();
    await server.register(cors, {
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        origin: (origin, cb) => {
            // Allow same-origin / server-to-server requests with no Origin header
            if (!origin) return cb(null, true);
            const normalized = origin.replace(/\/+$/, '');
            if (allowedOrigins.has(normalized)) {
                return cb(null, true);
            }
            return cb(Object.assign(new Error('Origin not allowed by CORS policy'), { statusCode: 403 }), false);
        },
    });

    // Security response headers
    server.addHook('onSend', async (_request, reply, payload) => {
        reply.header('X-Content-Type-Options', 'nosniff');
        reply.header('X-Frame-Options', 'DENY');
        reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
        reply.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        if (isProd) {
            reply.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }
        return payload;
    });

    // Global error handler to avoid leaking stack traces
    server.setErrorHandler((error, request, reply) => {
        request.log.error(error);
        const errObj = error as { statusCode?: number; message?: string };
        const statusCode = errObj?.statusCode || 500;
        if (statusCode >= 500) {
            return reply.code(500).send({ error: 'An unexpected server error occurred.' });
        }
        return reply.code(statusCode).send({ error: errObj?.message || 'Request failed.' });
    });

    server.register(authRoutes);
    server.register(projectRoutes);
    server.register(deliverableRoutes);
    server.register(scopeRoutes);
    server.register(leadRoutes);
    server.register(contactRoutes);
    server.register(teamRoutes);
    server.register(taskRoutes);
    server.register(invoiceRoutes);
    server.register(dailyReportRoutes);
    server.register(messageRoutes);
    server.register(checkInRoutes);
    server.register(workspaceRoutes);
    server.register(uploadRoutes);
    server.register(proposalRoutes);
    server.register(timeEntryRoutes);
    server.register(integrationRoutes);
    server.register(agencyOpsRoutes);
    server.register(aiRoutes);

    server.get('/health', async () => {
        return { status: 'ok', service: 'scopesync-api' };
    });

    // Protected diagnostic endpoint (Company Admin only)
    server.get('/test-email', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Admin access required' });
        }
        const { to } = request.query as { to?: string };
        if (!to || !to.includes('@')) {
            return reply.code(400).send({ error: 'Provide a valid ?to=email parameter' });
        }
        const res = await sendOtpEmail(to.trim().toLowerCase(), '000000', 'ScopeSync email configuration test');
        return reply.code(res.success ? 200 : 502).send(res);
    });

    return server;
};

const start = async () => {
    try {
        const server = await buildServer();
        const port = parseInt(process.env.PORT || '4000', 10);
        await server.listen({ port, host: '0.0.0.0' });
        console.log(`ScopeSync API listening on port ${port}`);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

export { buildServer };

if (require.main === module) {
    start();
}

let cachedApp: FastifyInstance | null = null;
const getApp = async () => {
    if (!cachedApp) {
        cachedApp = await buildServer();
        await cachedApp.ready();
    }
    return cachedApp;
};

export default async (req: any, res: any) => {
    const app = await getApp();
    app.server.emit('request', req, res);
};
