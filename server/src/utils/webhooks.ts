import crypto from 'crypto';
import { prisma } from '../index';

const isPrivateHost = (hostname: string): boolean => {
    const h = hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.endsWith('.local')) return true;
    if (/^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
    const match172 = h.match(/^172\.(\d+)\./);
    if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
    return false;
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
    // Prevent CSV formula injection in Excel / Google Sheets
    if (/^[=+\-@\t\r]/.test(s)) {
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
