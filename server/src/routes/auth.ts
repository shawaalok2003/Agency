import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../index';
import {
    signToken,
    authenticate,
    setAuthCookie,
    clearAuthCookie,
    deriveWorkspaceSlug,
    getTenantContext,
    sanitizeUser,
    hashOtp,
    timingSafeEqualHex,
} from '../utils/auth';
import { createRateLimiter } from '../utils/rateLimit';
import { sendOtpEmail, sendPasswordResetEmail } from '../services/emailService';
import { getWebUrl } from '../utils/config';

const registerSchema = z.object({
    email: z.string().email('Please provide a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    name: z.string().trim().min(1).max(120).optional(),
    companyName: z.string().trim().min(1).max(120).optional(),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(128),
});

const googleLoginSchema = z.object({
    credential: z.string().min(1, 'Google credential token is required'),
});

const otpEmailSchema = z.object({
    email: z.string().email('A valid email address is required'),
});

const verifyOtpSchema = z.object({
    email: z.string().email(),
    otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});

const resetPasswordSchema = z.object({
    email: z.string().email(),
    otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit recovery code'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const authRateLimit = createRateLimiter({ name: 'auth', max: 20, windowMs: 15 * 60 * 1000 });
const otpRateLimit = createRateLimiter({ name: 'otp', max: 6, windowMs: 15 * 60 * 1000 });

const buildPublicUser = (user: any, resolvedCompany: string) => ({
    id: user.id,
    email: user.email,
    name: user.name || user.email.split('@')[0],
    role: user.role,
    companyName: resolvedCompany,
    department: user.department || 'MANAGEMENT',
    phone: user.phone || null,
    plan: user.plan,
    trialEndsAt: user.trialEndsAt,
});

export async function authRoutes(server: FastifyInstance) {
    // 1. Send OTP for email verification
    server.post('/auth/send-otp', { preHandler: [otpRateLimit] }, async (request, reply) => {
        const parsed = otpEmailSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'A valid email address is required' });
        }
        const normalizedEmail = parsed.data.email.toLowerCase().trim();
        const key = `verify:${normalizedEmail}`;
        const otp = crypto.randomInt(100000, 1000000).toString();
        const hashed = hashOtp('verify', normalizedEmail, otp);
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await prisma.otpVerification.deleteMany({ where: { email: key } });
        await prisma.otpVerification.create({
            data: { email: key, otp: hashed, expiresAt },
        });

        const delivery = await sendOtpEmail(normalizedEmail, otp, 'Confirm your ScopeSync email');
        if (!delivery.success) {
            return reply.code(502).send({ error: 'Unable to send verification email right now.' });
        }

        return {
            success: true,
            message: 'Verification code sent.',
            provider: delivery.provider,
        };
    });

    // 1b. Verify email OTP
    server.post('/auth/verify-email', { preHandler: [otpRateLimit] }, async (request, reply) => {
        const parsed = verifyOtpSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid verification input' });
        }
        const normalizedEmail = parsed.data.email.toLowerCase().trim();
        const key = `verify:${normalizedEmail}`;

        const record = await prisma.otpVerification.findFirst({
            where: { email: key },
            orderBy: { createdAt: 'desc' },
        });
        if (!record || record.expiresAt < new Date()) {
            return reply.code(400).send({ error: 'Verification code expired. Please request a new one.' });
        }

        const expectedHash = hashOtp('verify', normalizedEmail, parsed.data.otp);
        if (!timingSafeEqualHex(record.otp, expectedHash)) {
            return reply.code(400).send({ error: 'Invalid verification code.' });
        }

        await prisma.otpVerification.deleteMany({ where: { email: key } });
        return { success: true, verified: true, message: 'Email verified successfully.' };
    });

    // 1c. Forgot Password — always returns generic message to prevent account enumeration
    server.post('/auth/forgot-password', { preHandler: [otpRateLimit] }, async (request, reply) => {
        const parsed = otpEmailSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: 'Please provide a valid email address' });
        }
        const normalizedEmail = parsed.data.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true, email: true } });

        if (user) {
            const key = `reset:${normalizedEmail}`;
            const otp = crypto.randomInt(100000, 1000000).toString();
            const hashed = hashOtp('reset', normalizedEmail, otp);
            const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

            await prisma.otpVerification.deleteMany({ where: { email: key } });
            await prisma.otpVerification.create({
                data: { email: key, otp: hashed, expiresAt },
            });

            const resetUrl = `${getWebUrl()}/forgot-password?email=${encodeURIComponent(normalizedEmail)}`;
            await sendPasswordResetEmail(normalizedEmail, otp, resetUrl);
        }

        return {
            success: true,
            message: 'If an account exists for that email, a password reset code has been sent.',
        };
    });

    // 1d. Reset Password with 6-digit recovery code
    server.post('/auth/reset-password', { preHandler: [otpRateLimit] }, async (request, reply) => {
        const parsed = resetPasswordSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid reset request' });
        }
        const normalizedEmail = parsed.data.email.toLowerCase().trim();
        const key = `reset:${normalizedEmail}`;

        const record = await prisma.otpVerification.findFirst({
            where: { email: key },
            orderBy: { createdAt: 'desc' },
        });
        if (!record || record.expiresAt < new Date()) {
            return reply.code(400).send({ error: 'Recovery code has expired. Please request a new one.' });
        }

        const expectedHash = hashOtp('reset', normalizedEmail, parsed.data.otp);
        if (!timingSafeEqualHex(record.otp, expectedHash)) {
            return reply.code(400).send({ error: 'Invalid recovery code.' });
        }

        const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (!user) {
            return reply.code(400).send({ error: 'Unable to reset password for this account.' });
        }

        const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
        await prisma.$transaction([
            prisma.user.update({
                where: { id: user.id },
                data: { passwordHash, loginPassword: null },
            }),
            prisma.otpVerification.deleteMany({ where: { email: key } }),
        ]);

        return { success: true, message: 'Password updated successfully. You can now sign in.' };
    });

    // 1e. Google Sign-In (verifies Google Identity Services ID token)
    server.post('/auth/google', { preHandler: [authRateLimit] }, async (request, reply) => {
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

        let tokenInfo: Record<string, any>;
        try {
            const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(parsed.data.credential)}`;
            const res = await fetch(verifyUrl);
            tokenInfo = (await res.json()) as Record<string, any>;
            if (!res.ok) {
                return reply.code(401).send({ error: 'Invalid or expired Google sign-in token' });
            }
        } catch (err) {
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

        let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        let isNewUser = false;
        if (!user) {
            isNewUser = true;
            const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
            const workspaceSlug = deriveWorkspaceSlug(normalizedEmail, crypto.randomUUID(), null);
            const collision = await prisma.user.findFirst({ where: { companyName: workspaceSlug }, select: { id: true } });
            const safeSlug = collision ? `${workspaceSlug}-${crypto.randomBytes(3).toString('hex')}` : workspaceSlug;
            user = await prisma.user.create({
                data: {
                    name: googleName,
                    email: normalizedEmail,
                    passwordHash: randomPasswordHash,
                    role: 'OWNER',
                    companyName: safeSlug,
                    department: 'MANAGEMENT',
                    plan: 'FREE',
                },
            });
        } else if (!user.companyName) {
            const workspaceSlug = deriveWorkspaceSlug(user.email, user.id, null);
            user = await prisma.user.update({
                where: { id: user.id },
                data: { companyName: workspaceSlug },
            });
        }

        const ctx = getTenantContext(user);
        const token = signToken({
            id: user.id,
            email: user.email,
            name: user.name || googleName,
            role: user.role,
            companyName: ctx.tenantKey,
            department: user.department || 'MANAGEMENT',
        });
        setAuthCookie(reply, token);

        return { token, isNewUser, user: buildPublicUser(user, ctx.tenantKey) };
    });

    // 2. Register user (always creates workspace OWNER — prevents client-side privilege escalation)
    server.post('/auth/register', { preHandler: [authRateLimit] }, async (request, reply) => {
        const result = registerSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid input data' });
        }

        const { email, password, name, companyName } = result.data;
        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (existingUser) {
            return reply.code(409).send({ error: 'An account with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const baseSlug = deriveWorkspaceSlug(normalizedEmail, crypto.randomUUID(), companyName);
        const existingSlug = await prisma.user.findFirst({ where: { companyName: baseSlug }, select: { id: true } });
        // Never attach a public signup as OWNER of an existing tenant
        const workspaceSlug = existingSlug ? `${baseSlug}-${crypto.randomBytes(3).toString('hex')}` : baseSlug;

        const user = await prisma.user.create({
            data: {
                name: name || normalizedEmail.split('@')[0],
                email: normalizedEmail,
                passwordHash: hashedPassword,
                role: 'OWNER',
                companyName: workspaceSlug,
                department: 'MANAGEMENT',
                plan: 'FREE',
            },
        });

        const token = signToken({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            companyName: workspaceSlug,
            department: user.department,
        });
        setAuthCookie(reply, token);

        return { token, user: buildPublicUser(user, workspaceSlug) };
    });

    // 3. User Login (Email & Password)
    server.post('/auth/login', { preHandler: [authRateLimit] }, async (request, reply) => {
        const result = loginSchema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: 'Invalid email or password' });
        }

        const { email, password } = result.data;
        const normalizedEmail = email.toLowerCase().trim();

        const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (!user) {
            return reply.code(401).send({ error: 'Invalid email or password' });
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
            return reply.code(401).send({ error: 'Invalid email or password' });
        }

        // Safely backfill workspace identifier if missing (never collide on consumer domains)
        let resolvedCompany = user.companyName?.trim() || '';
        if (!resolvedCompany || resolvedCompany.toLowerCase() === 'gmail') {
            resolvedCompany = deriveWorkspaceSlug(user.email, user.id, null);
            await prisma.user.update({
                where: { id: user.id },
                data: { companyName: resolvedCompany },
            });
            user.companyName = resolvedCompany;
        }

        const ctx = getTenantContext(user);
        const token = signToken({
            id: user.id,
            email: user.email,
            name: user.name || user.email.split('@')[0],
            role: user.role,
            companyName: ctx.tenantKey,
            department: user.department || 'MANAGEMENT',
        });
        setAuthCookie(reply, token);

        return { token, user: buildPublicUser(user, ctx.tenantKey) };
    });

    // 3b. Secure logout (clears HttpOnly cookie)
    server.post('/auth/logout', async (_request, reply) => {
        clearAuthCookie(reply);
        return { success: true };
    });

    // 4. Admin creates team member account (never stores plaintext password)
    server.post('/auth/create-team-user', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can create team accounts' });
        }

        const schema = z.object({
            name: z.string().trim().min(1, 'Name is required').max(120),
            email: z.string().email('Valid email is required'),
            password: z.string().min(8, 'Password must be at least 8 characters').max(128),
            role: z.enum(['ADMIN', 'SALES', 'DEVELOPER', 'DESIGNER', 'OPERATIONS', 'TEAM_MEMBER']).default('SALES'),
            department: z.string().trim().min(1).max(60).default('SALES'),
            phone: z.string().trim().max(30).optional(),
        });

        const result = schema.safeParse(request.body);
        if (!result.success) {
            return reply.code(400).send({ error: result.error.errors[0]?.message || 'Invalid team user input' });
        }

        const { name, email, password, role, department, phone } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const passwordHash = await bcrypt.hash(password, 12);

        const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (existing) {
            // Prevent modifying accounts belonging to other workspaces
            if (existing.companyName && existing.companyName !== ctx.tenantKey) {
                return reply.code(409).send({ error: 'An account with this email already belongs to another workspace.' });
            }
            if (existing.role === 'OWNER' && existing.id !== ctx.userId) {
                return reply.code(403).send({ error: 'Cannot overwrite the primary workspace owner account.' });
            }

            const updatedUser = await prisma.$transaction(async (tx) => {
                const u = await tx.user.update({
                    where: { id: existing.id },
                    data: {
                        name,
                        passwordHash,
                        loginPassword: null,
                        role: existing.role === 'OWNER' ? 'OWNER' : (role as any),
                        department,
                        companyName: ctx.tenantKey,
                        phone: phone ?? null,
                    },
                });
                await tx.teamMember.upsert({
                    where: { email: normalizedEmail },
                    create: {
                        name,
                        email: normalizedEmail,
                        role: role === 'SALES' ? 'Sales Representative' : role,
                        department,
                        phone: phone ?? null,
                        loginPassword: null,
                        companyName: ctx.tenantKey,
                        status: 'ACTIVE',
                        rating: 5.0,
                    },
                    update: {
                        name,
                        role: role === 'SALES' ? 'Sales Representative' : role,
                        department,
                        phone: phone ?? null,
                        loginPassword: null,
                        companyName: ctx.tenantKey,
                        status: 'ACTIVE',
                    },
                });
                return u;
            });

            return {
                success: true,
                message: `Credentials updated for ${name} (${normalizedEmail}). Share the temporary password securely.`,
                user: sanitizeUser(updatedUser),
            };
        }

        const existingMember = await prisma.teamMember.findUnique({ where: { email: normalizedEmail } });
        if (existingMember && existingMember.companyName !== ctx.tenantKey) {
            return reply.code(409).send({ error: 'This email cannot be added to your workspace.' });
        }

        const newUser = await prisma.$transaction(async (tx) => {
            const u = await tx.user.create({
                data: {
                    name,
                    email: normalizedEmail,
                    passwordHash,
                    loginPassword: null,
                    role: role as any,
                    department,
                    companyName: ctx.tenantKey,
                    phone: phone ?? null,
                    plan: 'FREE',
                },
            });
            await tx.teamMember.upsert({
                where: { email: normalizedEmail },
                create: {
                    name,
                    email: normalizedEmail,
                    role: role === 'SALES' ? 'Sales Representative' : role,
                    department,
                    phone: phone ?? null,
                    loginPassword: null,
                    companyName: ctx.tenantKey,
                    status: 'ACTIVE',
                    rating: 5.0,
                },
                update: {
                    name,
                    role: role === 'SALES' ? 'Sales Representative' : role,
                    department,
                    phone: phone ?? null,
                    loginPassword: null,
                    companyName: ctx.tenantKey,
                    status: 'ACTIVE',
                },
            });
            return u;
        });

        return {
            success: true,
            message: `Team account created for ${name} (${normalizedEmail}). Share their temporary password securely.`,
            user: sanitizeUser(newUser),
        };
    });

    // 5. Get current authenticated user profile
    server.get('/auth/me', { preHandler: [authenticate] }, async (request, reply) => {
        const userId = (request as any).user.id;
        const user = await prisma.user.findUnique({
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
                trialEndsAt: true,
            },
        });
        if (!user) return reply.code(404).send({ error: 'User not found' });
        return user;
    });

    // 5b. Update workspace / profile settings (safe fields only)
    server.patch('/auth/me', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const schema = z.object({
            name: z.string().trim().min(1).max(120).optional(),
            phone: z.string().trim().max(30).nullable().optional(),
            department: z.string().trim().min(1).max(60).optional(),
        });
        const parsed = schema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid profile input' });
        }
        const updated = await prisma.user.update({
            where: { id: ctx.userId },
            data: {
                ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
                ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
                ...(parsed.data.department !== undefined ? { department: parsed.data.department } : {}),
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                companyName: true,
                department: true,
                phone: true,
                plan: true,
                trialEndsAt: true,
            },
        });
        return updated;
    });

    // 6. Upgrade plan — disabled until a verified payment gateway is integrated
    server.post('/auth/upgrade', { preHandler: [authenticate] }, async (_request, reply) => {
        return reply.code(501).send({
            error: 'Paid billing is not enabled yet. All early-access features are available on the free workspace plan.',
        });
    });

    // 7. Admin: Delete a user or team member strictly within the caller's workspace
    server.delete('/auth/users/:id', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied: Only workspace admins can delete accounts.' });
        }

        const { id } = request.params as { id: string };

        const targetUser = await prisma.user.findFirst({
            where: { id, companyName: ctx.tenantKey },
        });
        if (targetUser) {
            if (targetUser.id === ctx.userId) {
                return reply.code(400).send({ error: 'You cannot delete your own account.' });
            }
            if (targetUser.role === 'OWNER') {
                return reply.code(403).send({ error: 'Cannot delete the workspace owner account.' });
            }

            await prisma.$transaction(async (tx) => {
                await tx.project.updateMany({ where: { userId: targetUser.id }, data: { userId: ctx.userId } });
                await tx.lead.updateMany({ where: { ownerId: targetUser.id }, data: { ownerId: ctx.userId } });
                await tx.contact.deleteMany({ where: { userId: targetUser.id } });
                await tx.dailyReport.deleteMany({ where: { userId: targetUser.id } });
                await tx.checkIn.deleteMany({ where: { userId: targetUser.id } });
                await tx.teamMessage.deleteMany({
                    where: {
                        companyName: ctx.tenantKey,
                        OR: [{ senderEmail: targetUser.email }, { recipientEmail: targetUser.email }],
                    },
                });
                await tx.teamMember.deleteMany({ where: { email: targetUser.email, companyName: ctx.tenantKey } });
                await tx.user.delete({ where: { id: targetUser.id } });
            });

            return { success: true, message: `Account ${targetUser.name || targetUser.email} removed permanently.` };
        }

        const targetMember = await prisma.teamMember.findFirst({
            where: { id, companyName: ctx.tenantKey },
        });
        if (targetMember) {
            const memberEmail = targetMember.email.toLowerCase().trim();
            await prisma.$transaction(async (tx) => {
                await tx.teamMember.delete({ where: { id: targetMember.id } });
                const linkedUser = await tx.user.findFirst({
                    where: { email: memberEmail, companyName: ctx.tenantKey },
                });
                if (linkedUser && linkedUser.id !== ctx.userId && linkedUser.role !== 'OWNER') {
                    await tx.project.updateMany({ where: { userId: linkedUser.id }, data: { userId: ctx.userId } });
                    await tx.lead.updateMany({ where: { ownerId: linkedUser.id }, data: { ownerId: ctx.userId } });
                    await tx.dailyReport.deleteMany({ where: { userId: linkedUser.id } });
                    await tx.checkIn.deleteMany({ where: { userId: linkedUser.id } });
                    await tx.user.delete({ where: { id: linkedUser.id } });
                }
            });
            return { success: true, message: `Team member ${targetMember.name || targetMember.email} removed permanently.` };
        }

        return reply.code(404).send({ error: 'User or team member not found in your workspace' });
    });

    // 8. Admin: List all users strictly within caller's workspace
    server.get('/auth/users', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        if (!ctx.isAdmin) {
            return reply.code(403).send({ error: 'Access denied.' });
        }
        const users = await prisma.user.findMany({
            where: { companyName: ctx.tenantKey },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                department: true,
                companyName: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        return users;
    });
}
