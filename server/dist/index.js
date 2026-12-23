"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildServer = exports.prisma = void 0;
require("dotenv/config");
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const client_1 = require("@prisma/client");
exports.prisma = new client_1.PrismaClient();
const auth_1 = require("./routes/auth");
const projects_1 = require("./routes/projects");
const deliverables_1 = require("./routes/deliverables");
const scopes_1 = require("./routes/scopes");
const leads_1 = require("./routes/leads");
const contacts_1 = require("./routes/contacts");
const team_1 = require("./routes/team");
const tasks_1 = require("./routes/tasks");
const invoices_1 = require("./routes/invoices");
const dailyReports_1 = require("./routes/dailyReports");
const messages_1 = require("./routes/messages");
const checkins_1 = require("./routes/checkins");
const workspace_1 = require("./routes/workspace");
const uploads_1 = require("./routes/uploads");
const proposals_1 = require("./routes/proposals");
const timeEntries_1 = require("./routes/timeEntries");
const integrations_1 = require("./routes/integrations");
const agencyOps_1 = require("./routes/agencyOps");
const ai_1 = require("./routes/ai");
const emailService_1 = require("./services/emailService");
const auth_2 = require("./utils/auth");
const getAllowedOrigins = () => {
    const origins = new Set([
        'https://scopesync.buildsteadstudio.com',
        'https://buildsteadstudio.com',
    ]);
    if (process.env.WEB_URL) {
        origins.add(process.env.WEB_URL.trim().replace(/\/+$/, ''));
    }
    if (process.env.ALLOWED_ORIGINS) {
        for (const o of process.env.ALLOWED_ORIGINS.split(',')) {
            const trimmed = o.trim().replace(/\/+$/, '');
            if (trimmed)
                origins.add(trimmed);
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
    const server = (0, fastify_1.default)({
        trustProxy: true,
        logger: isProd ? { level: 'warn' } : true,
        bodyLimit: 1024 * 1024, // 1 MB JSON payload limit
        rewriteUrl: (req) => {
            let url = req.url ? req.url.replace(/\/{2,}/g, '/') : '/';
            if (url.startsWith('/api/')) {
                url = url.slice(4);
            }
            else if (url === '/api') {
                url = '/';
            }
            return url;
        },
    });
    const allowedOrigins = getAllowedOrigins();
    await server.register(cors_1.default, {
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        origin: (origin, cb) => {
            // Allow same-origin / server-to-server requests with no Origin header
            if (!origin)
                return cb(null, true);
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
        const errObj = error;
        const statusCode = errObj?.statusCode || 500;
        if (statusCode >= 500) {
            return reply.code(500).send({ error: 'An unexpected server error occurred.' });
        }
        return reply.code(statusCode).send({ error: errObj?.message || 'Request failed.' });
    });
    server.register(auth_1.authRoutes);
    server.register(projects_1.projectRoutes);
    server.register(deliverables_1.deliverableRoutes);
    server.register(scopes_1.scopeRoutes);
    server.register(leads_1.leadRoutes);
    server.register(contacts_1.contactRoutes);
    server.register(team_1.teamRoutes);
    server.register(tasks_1.taskRoutes);
    server.register(invoices_1.invoiceRoutes);
    server.register(dailyReports_1.dailyReportRoutes);
    server.register(messages_1.messageRoutes);
    server.register(checkins_1.checkInRoutes);
    server.register(workspace_1.workspaceRoutes);
    server.register(uploads_1.uploadRoutes);
    server.register(proposals_1.proposalRoutes);
    server.register(timeEntries_1.timeEntryRoutes);
    server.register(integrations_1.integrationRoutes);
    server.register(agencyOps_1.agencyOpsRoutes);
    server.register(ai_1.aiRoutes);
    server.get('/health', async () => {
        return { status: 'ok', service: 'scopesync-api' };
    });
    // Protected diagnostic endpoint (Company Admin only)
    server.get('/test-email', { preHandler: [auth_2.authenticate] }, async (request, reply) => {
        const ctx = (0, auth_2.getTenantContext)(request.user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Admin access required' });
        }
        const { to } = request.query;
        if (!to || !to.includes('@')) {
            return reply.code(400).send({ error: 'Provide a valid ?to=email parameter' });
        }
        const res = await (0, emailService_1.sendOtpEmail)(to.trim().toLowerCase(), '000000', 'ScopeSync email configuration test');
        return reply.code(res.success ? 200 : 502).send(res);
    });
    return server;
};
exports.buildServer = buildServer;
const start = async () => {
    try {
        const server = await buildServer();
        const port = parseInt(process.env.PORT || '4000', 10);
        await server.listen({ port, host: '0.0.0.0' });
        console.log(`ScopeSync API listening on port ${port}`);
    }
    catch (err) {
        console.error(err);
        process.exit(1);
    }
};
if (require.main === module) {
    start();
}
let cachedApp = null;
const getApp = async () => {
    if (!cachedApp) {
        cachedApp = await buildServer();
        await cachedApp.ready();
    }
    return cachedApp;
};
exports.default = async (req, res) => {
    const app = await getApp();
    app.server.emit('request', req, res);
};
