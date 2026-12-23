import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { FastifyRequest, FastifyReply } from 'fastify';

const IS_PROD = process.env.NODE_ENV === 'production';
const IS_HTTPS_ENV = process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test';

const resolveJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET?.trim();
    if (secret && secret.length >= 16) {
        if (secret.length < 32) {
            console.warn('[Security Warning] JWT_SECRET is shorter than 32 characters. Rotate to a 32-byte random hex string.');
        }
        return secret;
    }
    if (IS_PROD) {
        throw new Error('FATAL: JWT_SECRET environment variable must be set (minimum 16 characters) in production.');
    }
    console.warn('[Security Warning] JWT_SECRET is missing or <16 chars. Using ephemeral random dev secret — set a 32-byte JWT_SECRET in server/.env.');
    return crypto.randomBytes(32).toString('hex');
};

const JWT_SECRET = resolveJwtSecret();
const OTP_HMAC_SECRET = process.env.OTP_HMAC_SECRET?.trim() || crypto.createHmac('sha256', JWT_SECRET).update('scopesync-otp-subkey').digest('hex');

export const isHttpUrl = (raw?: string | null): boolean => {
    if (!raw || typeof raw !== 'string') return false;
    try {
        const parsed = new URL(raw.trim());
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
};

export const signPortalOtpToken = (projectId: string): string => {
    return jwt.sign({ purpose: 'client-portal-otp', projectId }, JWT_SECRET, { expiresIn: '2h' });
};

export const verifyPortalOtpToken = (token: string | undefined, expectedProjectId: string): boolean => {
    if (!token) return false;
    try {
        const decoded = jwt.verify(token, JWT_SECRET) as { purpose?: string; projectId?: string };
        return decoded?.purpose === 'client-portal-otp' && decoded?.projectId === expectedProjectId;
    } catch {
        return false;
    }
};

export const AUTH_COOKIE_NAME = 'scopesync_token';

export const PERSONAL_EMAIL_DOMAINS = new Set([
    'gmail.com',
    'googlemail.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'msn.com',
    'yahoo.com',
    'yahoo.co.in',
    'icloud.com',
    'me.com',
    'proton.me',
    'protonmail.com',
    'aol.com',
    'zoho.com',
    'rediffmail.com',
]);

export interface AuthUser {
    id: string;
    email: string;
    name?: string | null;
    role: string;
    companyName?: string | null;
    department?: string | null;
}

export interface TenantContext {
    userId: string;
    email: string;
    name: string;
    role: string;
    department: string;
    tenantKey: string;
    isAdmin: boolean;
}

/**
 * Derives a safe workspace/company identifier on initial signup.
 * For personal email domains (e.g. gmail.com), uses a user-specific slug so
 * unrelated accounts never collide in the same tenant.
 */
export const deriveWorkspaceSlug = (email: string, userIdSeed?: string, providedName?: string | null): string => {
    if (providedName && providedName.trim()) {
        const cleaned = providedName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (cleaned) return cleaned;
    }
    const normalized = email.toLowerCase().trim();
    const [localPart, domain] = normalized.split('@');
    if (domain && !PERSONAL_EMAIL_DOMAINS.has(domain)) {
        const base = domain.split('.')[0].replace(/[^a-z0-9]+/g, '-');
        if (base) return base;
    }
    const suffix = userIdSeed
        ? userIdSeed.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase()
        : crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 8);
    const prefix = (localPart || 'ws').replace(/[^a-z0-9]+/g, '-').slice(0, 20);
    return `${prefix}-${suffix}`;
};

export const getTenantContext = (user: AuthUser): TenantContext => {
    const email = (user.email || '').toLowerCase().trim();
    const role = (user.role || 'TEAM_MEMBER').toUpperCase();
    const department = (user.department || (role === 'SALES' ? 'SALES' : 'MANAGEMENT')).toUpperCase();
    const rawCompany = user.companyName?.trim();
    // Never allow a shared consumer domain string as a tenant key
    const tenantKey = rawCompany && !PERSONAL_EMAIL_DOMAINS.has(`${rawCompany.toLowerCase()}.com`) && rawCompany.toLowerCase() !== 'gmail'
        ? rawCompany
        : `ws-${user.id}`;
    return {
        userId: user.id,
        email,
        name: user.name?.trim() || email.split('@')[0] || 'User',
        role,
        department,
        tenantKey,
        isAdmin: role === 'OWNER' || role === 'ADMIN',
    };
};

export const isSameTenant = (
    record: { companyName?: string | null; userId?: string | null; ownerId?: string | null },
    ctx: TenantContext
): boolean => {
    if (record.companyName && record.companyName === ctx.tenantKey) {
        return true;
    }
    if (record.userId && record.userId === ctx.userId) {
        return true;
    }
    if (record.ownerId && record.ownerId === ctx.userId) {
        return true;
    }
    return false;
};

export const signToken = (payload: object) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

export const verifyToken = (token: string): AuthUser | null => {
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (typeof decoded === 'object' && decoded !== null && 'id' in decoded && 'email' in decoded) {
            return decoded as AuthUser;
        }
        return null;
    } catch {
        return null;
    }
};

export const parseCookies = (cookieHeader?: string): Record<string, string> => {
    const result: Record<string, string> = {};
    if (!cookieHeader) return result;
    for (const part of cookieHeader.split(';')) {
        const eqIdx = part.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = part.slice(0, eqIdx).trim();
        const val = part.slice(eqIdx + 1).trim();
        try {
            result[key] = decodeURIComponent(val);
        } catch {
            // Skip malformed cookie values instead of throwing URIError
        }
    }
    return result;
};

export const setAuthCookie = (reply: FastifyReply, token: string) => {
    const attrs = [
        `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${7 * 24 * 60 * 60}`,
    ];
    if (IS_HTTPS_ENV) {
        attrs.push('Secure');
    }
    reply.header('Set-Cookie', attrs.join('; '));
};

export const clearAuthCookie = (reply: FastifyReply) => {
    const attrs = [
        `${AUTH_COOKIE_NAME}=`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=0',
    ];
    if (IS_HTTPS_ENV) {
        attrs.push('Secure');
    }
    reply.header('Set-Cookie', attrs.join('; '));
};

export const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        let token: string | undefined;
        const authHeader = request.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.slice(7).trim();
        }
        if (!token) {
            const cookies = parseCookies(request.headers.cookie);
            token = cookies[AUTH_COOKIE_NAME];
        }
        if (!token) {
            return reply.code(401).send({ error: 'Authentication required' });
        }
        const decoded = verifyToken(token);
        if (!decoded) {
            return reply.code(401).send({ error: 'Session expired or invalid token. Please sign in again.' });
        }
        (request as any).user = decoded;
    } catch {
        return reply.code(401).send({ error: 'Authentication failed. Please sign in.' });
    }
};

/**
 * Strips sensitive fields before sending user objects to clients.
 */
export const sanitizeUser = <T extends Record<string, any>>(user: T) => {
    const { passwordHash: _ph, loginPassword: _lp, ...safe } = user;
    return safe;
};

/**
 * Strips plaintext credential fields before returning team member records.
 */
export const sanitizeTeamMember = <T extends Record<string, any>>(member: T) => {
    const { loginPassword: _lp, ...safe } = member;
    return safe;
};

/**
 * Generates a salted SHA-256 hash for one-time codes (OTP, reset tokens, etc.).
 */
export const hashOtp = (purpose: string, email: string, code: string): string => {
    return crypto
        .createHmac('sha256', OTP_HMAC_SECRET)
        .update(`${purpose}:${email.toLowerCase().trim()}:${code.trim()}`)
        .digest('hex');
};

export const timingSafeEqualHex = (a: string, b: string): boolean => {
    if (a.length !== b.length) return false;
    try {
        return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
    } catch {
        return false;
    }
};
