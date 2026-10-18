"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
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
const emailService_1 = require("./services/emailService");
const buildServer = async () => {
    const server = (0, fastify_1.default)({
        logger: true,
        rewriteUrl: (req) => {
            let url = req.url ? req.url.replace(/\/{2,}/g, '/') : '/';
            if (url.startsWith('/api/')) {
                url = url.slice(4);
            }
            else if (url === '/api') {
                url = '/';
            }
            return url;
        }
    });
    await server.register(cors_1.default, {
        origin: '*',
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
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
    server.get('/health', async () => {
        return { status: 'ok' };
    });
    server.get('/test-email', async (request, reply) => {
        const { to } = request.query;
        if (!to)
            return reply.code(400).send({ error: 'Provide ?to=email param' });
        const target = to;
        const res = await (0, emailService_1.sendOtpEmail)(target, '999888');
        return res;
    });
    return server;
};
const start = async () => {
    try {
        const server = await buildServer();
        const port = parseInt(process.env.PORT || '4000');
        await server.listen({ port, host: '0.0.0.0' });
        console.log(`Server listening on port ${port}`);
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
