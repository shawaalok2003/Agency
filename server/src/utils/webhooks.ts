import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import { prisma } from '../index';

const isPrivateIpv4 = (ip: string): boolean => {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT
    return false;
};

export const isPrivateHost = (hostname: string): boolean => {
    const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
        h === 'localhost' ||
        h === 'metadata.google.internal' ||
        h === '0.0.0.0' ||
        h === '::1' ||
        h === '::' ||
        h.endsWith('.local') ||
        h.endsWith('.internal')
    ) {
        return true;
    }
    // Block numeric/hex obfuscated IPv4 hostnames (e.g. 2130706433 or 0x7f000001)
    if (/^(0x[0-9a-f]+|\d+)$/i.test(h)) return true;
    // Unwrap IPv6-mapped IPv4 addresses (e.g. ::ffff:127.0.0.1)
    if (h.startsWith('::ffff:')) {
        const mapped = h.slice(7);
        if (net.isIPv4(mapped)) return isPrivateIpv4(mapped);
        return true;
    }
    if (net.isIPv6(h)) {
        if (h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true;
        return false;
    }
    if (net.isIPv4(h)) return isPrivateIpv4(h);
    return false;
};

const resolvesToSafeIp = async (rawUrl: string): Promise<boolean> => {
    try {
        const parsed = new URL(rawUrl);
        if (isPrivateHost(parsed.hostname)) return false;
        const records = await dns.lookup(parsed.hostname, { all: true });
        if (!records.length) return false;
        return records.every((rec) => !isPrivateHost(rec.address));
    } catch {
        return false;
    }
};

export const isSafeWebhookUrl = (rawUrl: string): boolean => {
    try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
        if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') return false;
        if (isPrivateHost(parsed.hostname)) return false;
        return true;
    } catch {
        return false;
    }
};

export const csvEscape = (value: unknown): string => {
    let s = String(value ?? '');
    // Prevent CSV formula injection including leading whitespace/control chars
    if (/^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/.test(s)) {
        s = `'${s}`;
    }
    if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
};

export const dispatchWorkspaceWebhook = async (
    companyName: string,
    event: string,
    payload: Record<string, any>
) => {
    try {
        const endpoints = await prisma.webhookEndpoint.findMany({
            where: { companyName, active: true },
        });
        if (!endpoints.length) return;

        const timestamp = new Date().toISOString();

        await Promise.all(
            endpoints
                .filter((ep) => ep.events === 'ALL' || ep.events.split(',').map((e) => e.trim()).includes(event))
                .map(async (ep) => {
                    if (!isSafeWebhookUrl(ep.url)) return;
                    if (!(await resolvesToSafeIp(ep.url))) return;

                    const isSlack = ep.url.includes('hooks.slack.com');
                    const bodyObj = isSlack
                        ? {
                              text: `*[ScopeSync]* \`${event}\` — ${payload.title || payload.name || JSON.stringify(payload)}`,
                          }
                        : { event, timestamp, workspace: companyName, data: payload };
                    const bodyStr = JSON.stringify(bodyObj);
                    const sig = crypto
                        .createHmac('sha256', ep.secret)
                        .update(`${timestamp}.${bodyStr}`)
                        .digest('hex');

                    const controller = new AbortController();
                    const timer = setTimeout(() => controller.abort(), 6000);
                    let statusCode = 0;
                    try {
                        const res = await fetch(ep.url, {
                            method: 'POST',
                            redirect: 'manual',
                            headers: {
                                'Content-Type': 'application/json',
                                'X-ScopeSync-Event': event,
                                'X-ScopeSync-Timestamp': timestamp,
                                'X-ScopeSync-Signature': `sha256=${sig}`,
                            },
                            body: bodyStr,
                            signal: controller.signal,
                        });
                        statusCode = res.status;
                    } catch {
                        statusCode = 0;
                    } finally {
                        clearTimeout(timer);
                    }

                    await prisma.webhookEndpoint.update({
                        where: { id: ep.id },
                        data: { lastStatus: statusCode, lastTriggeredAt: new Date() },
                    }).catch(() => {});
                })
        );
    } catch {
        // Non-blocking best-effort delivery
    }
};
