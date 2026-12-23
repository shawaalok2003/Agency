"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.timingSafeEqualHex = exports.hashOtp = exports.sanitizeTeamMember = exports.sanitizeUser = exports.authenticate = exports.clearAuthCookie = exports.setAuthCookie = exports.parseCookies = exports.verifyToken = exports.signToken = exports.isSameTenant = exports.getTenantContext = exports.deriveWorkspaceSlug = exports.PERSONAL_EMAIL_DOMAINS = exports.AUTH_COOKIE_NAME = exports.verifyPortalOtpToken = exports.signPortalOtpToken = exports.isHttpUrl = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const IS_PROD = process.env.NODE_ENV === 'production';
const IS_HTTPS_ENV = process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test';
const resolveJwtSecret = () => {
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
    return crypto_1.default.randomBytes(32).toString('hex');
};
const JWT_SECRET = resolveJwtSecret();
const OTP_HMAC_SECRET = process.env.OTP_HMAC_SECRET?.trim() || crypto_1.default.createHmac('sha256', JWT_SECRET).update('scopesync-otp-subkey').digest('hex');
const isHttpUrl = (raw) => {
    if (!raw || typeof raw !== 'string')
        return false;
    try {
        const parsed = new URL(raw.trim());
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    }
    catch {
        return false;
    }
};
exports.isHttpUrl = isHttpUrl;
const signPortalOtpToken = (projectId) => {
    return jsonwebtoken_1.default.sign({ purpose: 'client-portal-otp', projectId }, JWT_SECRET, { expiresIn: '2h' });
};
exports.signPortalOtpToken = signPortalOtpToken;
const verifyPortalOtpToken = (token, expectedProjectId) => {
    if (!token)
        return false;
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        return decoded?.purpose === 'client-portal-otp' && decoded?.projectId === expectedProjectId;
    }
    catch {
        return false;
    }
};
exports.verifyPortalOtpToken = verifyPortalOtpToken;
exports.AUTH_COOKIE_NAME = 'scopesync_token';
exports.PERSONAL_EMAIL_DOMAINS = new Set([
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
/**
 * Derives a safe workspace/company identifier on initial signup.
 * For personal email domains (e.g. gmail.com), uses a user-specific slug so
 * unrelated accounts never collide in the same tenant.
 */
const deriveWorkspaceSlug = (email, userIdSeed, providedName) => {
    if (providedName && providedName.trim()) {
        const cleaned = providedName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (cleaned)
            return cleaned;
    }
    const normalized = email.toLowerCase().trim();
    const [localPart, domain] = normalized.split('@');
    if (domain && !exports.PERSONAL_EMAIL_DOMAINS.has(domain)) {
        const base = domain.split('.')[0].replace(/[^a-z0-9]+/g, '-');
        if (base)
            return base;
    }
    const suffix = userIdSeed
        ? userIdSeed.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase()
        : crypto_1.default.createHash('sha256').update(normalized).digest('hex').slice(0, 8);
    const prefix = (localPart || 'ws').replace(/[^a-z0-9]+/g, '-').slice(0, 20);
    return `${prefix}-${suffix}`;
};
exports.deriveWorkspaceSlug = deriveWorkspaceSlug;
const getTenantContext = (user) => {
    const email = (user.email || '').toLowerCase().trim();
    const role = (user.role || 'TEAM_MEMBER').toUpperCase();
    const department = (user.department || (role === 'SALES' ? 'SALES' : 'MANAGEMENT')).toUpperCase();
    const rawCompany = user.companyName?.trim();
    // Never allow a shared consumer domain string as a tenant key
    const tenantKey = rawCompany && !exports.PERSONAL_EMAIL_DOMAINS.has(`${rawCompany.toLowerCase()}.com`) && rawCompany.toLowerCase() !== 'gmail'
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
exports.getTenantContext = getTenantContext;
const isSameTenant = (record, ctx) => {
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
exports.isSameTenant = isSameTenant;
const signToken = (payload) => {
    return jsonwebtoken_1.default.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};
exports.signToken = signToken;
const verifyToken = (token) => {
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        if (typeof decoded === 'object' && decoded !== null && 'id' in decoded && 'email' in decoded) {
            return decoded;
        }
        return null;
    }
    catch {
        return null;
    }
};
exports.verifyToken = verifyToken;
const parseCookies = (cookieHeader) => {
    const result = {};
    if (!cookieHeader)
        return result;
    for (const part of cookieHeader.split(';')) {
        const eqIdx = part.indexOf('=');
        if (eqIdx <= 0)
            continue;
        const key = part.slice(0, eqIdx).trim();
        const val = part.slice(eqIdx + 1).trim();
        try {
            result[key] = decodeURIComponent(val);
        }
        catch {
            // Skip malformed cookie values instead of throwing URIError
        }
    }
    return result;
};
exports.parseCookies = parseCookies;
const setAuthCookie = (reply, token) => {
    const attrs = [
        `${exports.AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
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
exports.setAuthCookie = setAuthCookie;
const clearAuthCookie = (reply) => {
    const attrs = [
        `${exports.AUTH_COOKIE_NAME}=`,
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
exports.clearAuthCookie = clearAuthCookie;
const authenticate = async (request, reply) => {
    try {
        let token;
        const authHeader = request.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.slice(7).trim();
        }
        if (!token) {
            const cookies = (0, exports.parseCookies)(request.headers.cookie);
            token = cookies[exports.AUTH_COOKIE_NAME];
        }
        if (!token) {
            return reply.code(401).send({ error: 'Authentication required' });
        }
        const decoded = (0, exports.verifyToken)(token);
        if (!decoded) {
            return reply.code(401).send({ error: 'Session expired or invalid token. Please sign in again.' });
        }
        request.user = decoded;
    }
    catch {
        return reply.code(401).send({ error: 'Authentication failed. Please sign in.' });
    }
};
exports.authenticate = authenticate;
/**
 * Strips sensitive fields before sending user objects to clients.
 */
const sanitizeUser = (user) => {
    const { passwordHash: _ph, loginPassword: _lp, ...safe } = user;
    return safe;
};
exports.sanitizeUser = sanitizeUser;
/**
 * Strips plaintext credential fields before returning team member records.
 */
const sanitizeTeamMember = (member) => {
    const { loginPassword: _lp, ...safe } = member;
    return safe;
};
exports.sanitizeTeamMember = sanitizeTeamMember;
/**
 * Generates a salted SHA-256 hash for one-time codes (OTP, reset tokens, etc.).
 */
const hashOtp = (purpose, email, code) => {
    return crypto_1.default
        .createHmac('sha256', OTP_HMAC_SECRET)
        .update(`${purpose}:${email.toLowerCase().trim()}:${code.trim()}`)
        .digest('hex');
};
exports.hashOtp = hashOtp;
const timingSafeEqualHex = (a, b) => {
    if (a.length !== b.length)
        return false;
    try {
        return crypto_1.default.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
    }
    catch {
        return false;
    }
};
exports.timingSafeEqualHex = timingSafeEqualHex;
