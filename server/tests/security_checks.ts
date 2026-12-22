import assert from 'assert';
import {
    deriveWorkspaceSlug,
    getTenantContext,
    isSameTenant,
    sanitizeUser,
    sanitizeTeamMember,
    hashOtp,
    timingSafeEqualHex,
    signToken,
    verifyToken,
    parseCookies,
} from '../src/utils/auth';
import { csvEscape, isPrivateHost, isSafeWebhookUrl } from '../src/utils/webhooks';

const runSecurityUnitTests = () => {
    let passed = 0;
    const test = (name: string, fn: () => void) => {
        fn();
        passed += 1;
        console.log(`  PASS: ${name}`);
    };

    console.log('--- Running ScopeSync Offline Security & Tenant-Isolation Unit Tests ---');

    test('Personal Gmail users never collide on workspace slug', () => {
        const a = deriveWorkspaceSlug('alice@gmail.com', '11111111-aaaa');
        const b = deriveWorkspaceSlug('alice@gmail.com', '22222222-bbbb');
        const c = deriveWorkspaceSlug('bob@gmail.com', '33333333-cccc');
        assert.notStrictEqual(a, 'gmail');
        assert.notStrictEqual(a, b);
        assert.notStrictEqual(a, c);
        assert.ok(!a.includes('@'));
    });

    test('Explicit workspace name is normalized cleanly', () => {
        const slug = deriveWorkspaceSlug('owner@gmail.com', '1234', 'Buildstead Studio!');
        assert.strictEqual(slug, 'buildstead-studio');
    });

    test('getTenantContext isolates legacy gmail companyName values', () => {
        const ctxA = getTenantContext({ id: 'u-1', email: 'a@gmail.com', role: 'OWNER', companyName: 'gmail' });
        const ctxB = getTenantContext({ id: 'u-2', email: 'b@gmail.com', role: 'OWNER', companyName: 'gmail' });
        assert.notStrictEqual(ctxA.tenantKey, ctxB.tenantKey);
        assert.strictEqual(ctxA.tenantKey, 'ws-u-1');
        assert.strictEqual(ctxB.tenantKey, 'ws-u-2');
    });

    test('isSameTenant blocks cross-tenant access even for OWNER role', () => {
        const tenantA = getTenantContext({ id: 'u-a', email: 'a@alpha.io', role: 'OWNER', companyName: 'alpha' });
        const otherRecord = { companyName: 'beta', userId: 'u-b', ownerId: 'u-b' };
        assert.strictEqual(isSameTenant(otherRecord, tenantA), false);
        assert.strictEqual(isSameTenant({ companyName: 'alpha', userId: 'u-member' }, tenantA), true);
    });

    test('sanitizeUser strips passwordHash and loginPassword', () => {
        const safe = sanitizeUser({
            id: 'u1',
            email: 'a@alpha.io',
            passwordHash: 'bcrypt-secret',
            loginPassword: 'plain-secret',
            role: 'ADMIN',
        });
        assert.strictEqual('passwordHash' in safe, false);
        assert.strictEqual('loginPassword' in safe, false);
        assert.strictEqual(safe.email, 'a@alpha.io');
    });

    test('sanitizeTeamMember strips plaintext loginPassword', () => {
        const safe = sanitizeTeamMember({
            id: 'm1',
            email: 'rep@alpha.io',
            loginPassword: 'plain-password',
            name: 'Rep',
        });
        assert.strictEqual('loginPassword' in safe, false);
        assert.strictEqual(safe.name, 'Rep');
    });

    test('OTP hashing uses purpose + email binding and constant-time comparison', () => {
        const h1 = hashOtp('verify', 'a@alpha.io', '123456');
        const h2 = hashOtp('verify', 'A@alpha.io', '123456');
        const hReset = hashOtp('reset', 'a@alpha.io', '123456');
        const hOther = hashOtp('verify', 'b@alpha.io', '123456');
        assert.strictEqual(timingSafeEqualHex(h1, h2), true);
        assert.strictEqual(timingSafeEqualHex(h1, hReset), false);
        assert.strictEqual(timingSafeEqualHex(h1, hOther), false);
    });

    test('JWT sign/verify round-trips valid user payload and rejects tampered tokens', () => {
        const token = signToken({ id: 'u1', email: 'a@alpha.io', role: 'OWNER', companyName: 'alpha' });
        const decoded = verifyToken(token);
        assert.ok(decoded);
        assert.strictEqual(decoded?.id, 'u1');
        assert.strictEqual(verifyToken(`${token}tampered`), null);
    });

    test('parseCookies extracts scopesync_token cleanly', () => {
        const parsed = parseCookies('foo=bar; scopesync_token=abc%2Edef%2Eghi; theme=dark');
        assert.strictEqual(parsed.scopesync_token, 'abc.def.ghi');
    });

    test('isPrivateHost blocks loopback, metadata, mapped IPv6, and obfuscated IPs', () => {
        for (const host of ['localhost', '127.0.0.1', '0.0.0.0', '169.254.169.254', '10.0.0.1', '192.168.1.1', '172.16.0.5', '::1', '::ffff:127.0.0.1', 'fe80::1', 'metadata.google.internal', '2130706433', '0x7f000001']) {
            assert.strictEqual(isPrivateHost(host), true, `Expected private host to be blocked: ${host}`);
        }
        assert.strictEqual(isPrivateHost('hooks.slack.com'), false);
    });

    test('isSafeWebhookUrl blocks private SSRF targets and allows public HTTPS', () => {
        assert.strictEqual(isSafeWebhookUrl('http://127.0.0.1:4000/internal'), false);
        assert.strictEqual(isSafeWebhookUrl('http://169.254.169.254/latest/meta-data'), false);
        assert.strictEqual(isSafeWebhookUrl('https://[::ffff:127.0.0.1]/hook'), false);
        assert.strictEqual(isSafeWebhookUrl('javascript:alert(1)'), false);
        assert.strictEqual(isSafeWebhookUrl('https://hooks.slack.com/services/T00/B00/XXX'), true);
    });

    test('csvEscape neutralizes Excel/Sheets formula injection', () => {
        assert.strictEqual(csvEscape('=SUM(A1:A2)'), "'=SUM(A1:A2)");
        assert.strictEqual(csvEscape('+cmd|calc'), "'+cmd|calc");
        assert.strictEqual(csvEscape('@alert'), "'@alert");
        assert.strictEqual(csvEscape('Acme Studio'), 'Acme Studio');
    });

    console.log(`\nALL ${passed} SECURITY UNIT TESTS PASSED.`);
};

runSecurityUnitTests();
