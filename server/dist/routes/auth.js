"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRoutes = authRoutes;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const index_1 = require("../index");
const auth_1 = require("../utils/auth");
const emailService_1 = require("../services/emailService");
const PERSONAL_EMAIL_DOMAINS = new Set([
    'gmail.com',
    'googlemail.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'yahoo.com',
    'icloud.com',
    'proton.me',
    'protonmail.com',
]);
const deriveCompanyName = (email, name) => {
    const [localPart, domain] = email.toLowerCase().split('@');
    if (domain && !PERSONAL_EMAIL_DOMAINS.has(domain)) {
        return domain.split('.')[0];
    }
    return name?.trim() || localPart || 'workspace';
};
const googleLoginSchema = zod_1.z.object({
    credential: zod_1.z.string().min(1, 'Google credential token is required'),
});
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
    name: zod_1.z.string().optional(),
    companyName: zod_1.z.string().optional(),
    role: zod_1.z.enum(['OWNER', 'ADMIN', 'SALES', 'DEVELOPER', 'DESIGNER', 'OPERATIONS', 'TEAM_MEMBER']).default('OWNER'),
    department: zod_1.z.string().default('MANAGEMENT'),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string(),
});
async function authRoutes(server) {
    // 1. Send OTP via Resend (or SMTP fallback)
    server.post('/auth/send-otp', async (request, reply) => {
        const { email } = request.body;
        if (!email || !email.includes('@')) {
            return reply.code(400).send({ error: 'A valid email address is required' });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const otp = crypto_1.default.randomInt(100000, 1000000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await index_1.prisma.otpVerification.deleteMany({ where: { email: normalizedEmail } });
        await index_1.prisma.otpVerification.create({
            data: { email: normalizedEmail, otp, expiresAt },
        });
        const delivery = await (0, emailService_1.sendOtpEmail)(normalizedEmail, otp);
        if (!delivery.success) {
            return reply.code(502).send({ error: delivery.error || 'Failed to send OTP email' });
        }
        const isProd = process.env.NODE_ENV === 'production';
        return {
            success: true,
            message: 'OTP sent successfully',
            provider: delivery.provider || (delivery.simulated ? 'simulated' : 'smtp'),
            ...(!isProd && delivery.simulated ? { devOtp: otp } : {}),
        };
    });
    // 1b. Google Sign-In (verifies Google Identity Services ID token)
    server.post('/auth/google', async (request, reply) => {
        const parsed = googleLoginSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Google credential token is required' });
        }
        const googleClientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();
        if (!googleClientId) {
            return reply.code(503).send({
                error: 'Google Sign-In is not configured on the server. Set GOOGLE_CLIENT_ID in environment variables.',
            });
        }
        let tokenInfo;
        try {
            const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(parsed.data.credential)}`;
            const res = await fetch(verifyUrl);
            tokenInfo = await res.json();
            if (!res.ok) {
                return reply.code(401).send({ error: 'Invalid or expired Google sign-in token' });
            }
        }
        catch (err) {
            request.log.error(err, 'Failed to verify Google ID token');
            return reply.code(502).send({ error: 'Unable to verify Google sign-in right now' });
        }
        const validIssuer = tokenInfo.iss === 'https://accounts.google.com' || tokenInfo.iss === 'accounts.google.com';
        const notExpired = Number(tokenInfo.exp) * 1000 > Date.now();
        const emailVerified = tokenInfo.email_verified === 'true' || tokenInfo.email_verified === true;
        if (tokenInfo.aud !== googleClientId || !validIssuer || !notExpired || !emailVerified || !tokenInfo.email) {
            return reply.code(401).send({ error: 'Google token verification failed' });
        }
        const normalizedEmail = String(tokenInfo.email).toLowerCase().trim();
        const googleName = typeof tokenInfo.name === 'string' && tokenInfo.name.trim()
            ? tokenInfo.name.trim()
            : normalizedEmail.split('@')[0];
        let user = await index_1.prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (!user) {
            const randomPasswordHash = await bcryptjs_1.default.hash(crypto_1.default.randomBytes(32).toString('hex'), 10);
            const trialDate = new Date();
            trialDate.setDate(trialDate.getDate() + 14);
            user = await index_1.prisma.user.create({
                data: {
                    name: googleName,
                    email: normalizedEmail,
                    passwordHash: randomPasswordHash,
                    role: 'OWNER',
                    companyName: deriveCompanyName(normalizedEmail, googleName),
                    department: 'MANAGEMENT',
                    plan: 'PRO',
                    trialEndsAt: trialDate,
                },
            });
        }
        else if (!user.companyName && user.role === 'OWNER') {
            const derivedCompany = deriveCompanyName(user.email, user.name || googleName);
            user = await index_1.prisma.user.update({
                where: { id: user.id },
                data: { companyName: derivedCompany, role: 'ADMIN', plan: 'PRO' },
            });
        }
        const resolvedCompany = user.companyName || deriveCompanyName(user.email, user.name || googleName);
        const token = (0, auth_1.signToken)({
            id: user.id,
            email: user.email,
            name: user.name || googleName,
            role: user.role,
            companyName: resolvedCompany,
            department: user.department || 'MANAGEMENT',
        });
        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name || googleName,
                role: user.role,
                companyName: resolvedCompany,
                department: user.department || 'MANAGEMENT',
                plan: user.plan,
                trialEndsAt: user.trialEndsAt,
            },
        };
    });
    // 2. Register user
    server.post('/auth/register', async (request, reply) => {
        const result = registerSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid input data' });
        }
        const { email, password, role, name, companyName, department } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await index_1.prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (existingUser) {
            return reply.code(400).send({ error: 'An account with this email already exists' });
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        const trialDate = new Date();
        trialDate.setDate(trialDate.getDate() + 14); // 14-day trial
        const user = await index_1.prisma.user.create({
            data: {
                name: name || normalizedEmail.split('@')[0],
                email: normalizedEmail,
                passwordHash: hashedPassword,
                role: role,
                companyName: companyName || normalizedEmail.split('@')[1]?.split('.')[0] || normalizedEmail.split('@')[0],
                department: department || (role === 'SALES' ? 'SALES' : 'MANAGEMENT'),
                plan: 'PRO',
                trialEndsAt: trialDate,
            },
        });
        const token = (0, auth_1.signToken)({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            companyName: user.companyName,
            department: user.department,
        });
        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                companyName: user.companyName,
                department: user.department,
                plan: user.plan,
            }
        };
    });
    // 3. User Login (Direct Email & Password - RBAC & Company Aware)
    server.post('/auth/login', async (request, reply) => {
        const result = loginSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: 'Invalid email or password' });
        }
        const { email, password } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const user = await index_1.prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (!user) {
            return reply.code(401).send({ error: 'Invalid email or password' });
        }
        const valid = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!valid) {
            return reply.code(401).send({ error: 'Invalid email or password' });
        }
        // Auto-assign companyName from email domain if missing
        if (!user.companyName && user.role === 'OWNER') {
            const derivedCompany = user.email.split('@')[1]?.split('.')[0] || user.email.split('@')[0];
            await index_1.prisma.user.update({
                where: { id: user.id },
                data: { companyName: derivedCompany, role: 'ADMIN', plan: 'PRO' }
            });
            user.companyName = derivedCompany;
            user.role = 'ADMIN';
        }
        const resolvedCompany = user.companyName || user.email.split('@')[1]?.split('.')[0] || user.email.split('@')[0];
        const token = (0, auth_1.signToken)({
            id: user.id,
            email: user.email,
            name: user.name || user.email.split('@')[0],
            role: user.role,
            companyName: resolvedCompany,
            department: user.department || 'MANAGEMENT',
        });
        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name || user.email.split('@')[0],
                role: user.role,
                companyName: resolvedCompany,
                department: user.department || 'MANAGEMENT',
                plan: user.plan,
                trialEndsAt: user.trialEndsAt,
            }
        };
    });
    // 4. Admin Creates Team Member Login Credentials
    server.post('/auth/create-team-user', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const caller = request.user;
        if (caller.role !== 'OWNER' && caller.role !== 'ADMIN') {
            return reply.code(403).send({ error: 'Access denied: Only Company Admins can create team accounts' });
        }
        const schema = zod_1.z.object({
            name: zod_1.z.string().min(1, 'Name is required'),
            email: zod_1.z.string().email('Valid email is required'),
            password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
            role: zod_1.z.enum(['ADMIN', 'SALES', 'DEVELOPER', 'DESIGNER', 'OPERATIONS', 'TEAM_MEMBER']).default('SALES'),
            department: zod_1.z.string().default('SALES'),
            phone: zod_1.z.string().optional(),
        });
        const result = schema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid team user input' });
        }
        const { name, email, password, role, department, phone } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const companyName = caller.companyName || caller.email.split('@')[1]?.split('.')[0] || caller.email.split('@')[0];
        // Check if user already exists
        const existing = await index_1.prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (existing) {
            if (existing.role === 'OWNER') {
                return reply.code(400).send({ error: `Cannot overwrite primary Company Admin account` });
            }
            // Update existing user credentials and reactivate
            const updatedUser = await index_1.prisma.user.update({
                where: { id: existing.id },
                data: {
                    name,
                    passwordHash,
                    loginPassword: password,
                    role: role,
                    department,
                    companyName,
                    phone
                }
            });
            // Upsert in TeamMember
            await index_1.prisma.teamMember.upsert({
                where: { email: normalizedEmail },
                create: {
                    name,
                    email: normalizedEmail,
                    role: role === 'SALES' ? 'Sales Representative' : role,
                    department,
                    phone,
                    loginPassword: password,
                    companyName,
                    status: 'ACTIVE',
                    rating: 5.0
                },
                update: {
                    name,
                    role: role === 'SALES' ? 'Sales Representative' : role,
                    department,
                    phone,
                    loginPassword: password,
                    status: 'ACTIVE'
                }
            });
            return {
                success: true,
                message: `Login credentials reset and account reactivated for ${name} (${normalizedEmail})`,
                user: {
                    id: updatedUser.id,
                    name: updatedUser.name,
                    email: updatedUser.email,
                    role: updatedUser.role,
                    department: updatedUser.department,
                    companyName: updatedUser.companyName,
                    loginPassword: password
                }
            };
        }
        const newUser = await index_1.prisma.user.create({
            data: {
                name,
                email: normalizedEmail,
                passwordHash,
                loginPassword: password,
                role: role,
                department,
                companyName,
                phone,
                plan: 'PRO',
            }
        });
        // Also add or sync in TeamMember table
        await index_1.prisma.teamMember.upsert({
            where: { email: normalizedEmail },
            create: {
                name,
                email: normalizedEmail,
                role: role === 'SALES' ? 'Sales Representative' : role,
                department,
                phone,
                loginPassword: password,
                companyName,
                status: 'ACTIVE',
                rating: 5.0
            },
            update: {
                name,
                role: role === 'SALES' ? 'Sales Representative' : role,
                department,
                phone,
                loginPassword: password,
                status: 'ACTIVE'
            }
        });
        return {
            success: true,
            message: `Login credentials generated for ${name} (${normalizedEmail}) in department ${department}`,
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                department: newUser.department,
                companyName: newUser.companyName,
                loginPassword: password
            }
        };
    });
    // 5. Get current authenticated user profile
    server.get('/auth/me', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const userId = request.user.id;
        const user = await index_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                companyName: true,
                department: true,
                phone: true,
                plan: true,
                trialEndsAt: true
            }
        });
        if (!user)
            return reply.code(404).send({ error: 'User not found' });
        return user;
    });
    // 6. Upgrade plan
    server.post('/auth/upgrade', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const userId = request.user.id;
        const user = await index_1.prisma.user.update({
            where: { id: userId },
            data: {
                plan: 'PRO',
                subscriptionStatus: 'ACTIVE',
            }
        });
        return user;
    });
    // 7. Admin: Delete any User or TeamMember account and clean up records
    server.delete('/auth/users/:id', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const caller = request.user;
        if (caller.role !== 'ADMIN' && caller.role !== 'OWNER') {
            return reply.code(403).send({ error: 'Access denied: Only Company Admin can delete accounts.' });
        }
        const { id } = request.params;
        // 1. Try finding in User model
        const targetUser = await index_1.prisma.user.findUnique({ where: { id } });
        if (targetUser) {
            if (targetUser.id === caller.id) {
                return reply.code(400).send({ error: 'You cannot delete your own account.' });
            }
            // Reassign any projects / leads to the caller to prevent foreign-key failure or lost data
            await index_1.prisma.project.updateMany({ where: { userId: targetUser.id }, data: { userId: caller.id } }).catch(() => { });
            await index_1.prisma.lead.updateMany({ where: { ownerId: targetUser.id }, data: { ownerId: caller.id } }).catch(() => { });
            await index_1.prisma.contact.deleteMany({ where: { userId: targetUser.id } }).catch(() => { });
            await index_1.prisma.dailyReport.deleteMany({ where: { userId: targetUser.id } }).catch(() => { });
            await index_1.prisma.checkIn.deleteMany({ where: { userId: targetUser.id } }).catch(() => { });
            await index_1.prisma.teamMessage.deleteMany({
                where: { OR: [{ senderEmail: targetUser.email }, { recipientEmail: targetUser.email }] }
            }).catch(() => { });
            await index_1.prisma.teamMember.deleteMany({ where: { email: targetUser.email } }).catch(() => { });
            await index_1.prisma.user.delete({ where: { id: targetUser.id } });
            return { success: true, message: `Account ${targetUser.name || targetUser.email} removed permanently.` };
        }
        // 2. Fallback: Try finding in TeamMember model
        const targetMember = await index_1.prisma.teamMember.findUnique({ where: { id } });
        if (targetMember) {
            const memberEmail = targetMember.email.toLowerCase().trim();
            await index_1.prisma.teamMember.delete({ where: { id } }).catch(() => { });
            const linkedUser = await index_1.prisma.user.findUnique({ where: { email: memberEmail } });
            if (linkedUser && linkedUser.id !== caller.id) {
                await index_1.prisma.project.updateMany({ where: { userId: linkedUser.id }, data: { userId: caller.id } }).catch(() => { });
                await index_1.prisma.lead.updateMany({ where: { ownerId: linkedUser.id }, data: { ownerId: caller.id } }).catch(() => { });
                await index_1.prisma.dailyReport.deleteMany({ where: { userId: linkedUser.id } }).catch(() => { });
                await index_1.prisma.checkIn.deleteMany({ where: { userId: linkedUser.id } }).catch(() => { });
                await index_1.prisma.user.delete({ where: { id: linkedUser.id } }).catch(() => { });
            }
            return { success: true, message: `Team member ${targetMember.name || targetMember.email} removed permanently.` };
        }
        return reply.code(404).send({ error: 'User or team member not found' });
    });
    // 8. Admin: List all users in the same company
    server.get('/auth/users', { preHandler: [auth_1.authenticate] }, async (request, reply) => {
        const caller = request.user;
        if (caller.role !== 'ADMIN' && caller.role !== 'OWNER') {
            return reply.code(403).send({ error: 'Access denied.' });
        }
        const companyName = caller.companyName;
        const users = await index_1.prisma.user.findMany({
            where: companyName ? { companyName } : {},
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                department: true,
                companyName: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' }
        });
        return users;
    });
}
