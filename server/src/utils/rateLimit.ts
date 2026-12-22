import { FastifyReply, FastifyRequest } from 'fastify';

interface RateBucket {
    count: number;
    resetAt: number;
}

const buckets = new Map<string, RateBucket>();

const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
        if (bucket.resetAt <= now) buckets.delete(key);
    }
}, 5 * 60 * 1000);
cleanupInterval.unref?.();

/**
 * Optional Upstash Redis REST counter for multi-instance / serverless scale.
 * Activates automatically when UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN are set.
 */
async function checkUpstashRateLimit(key: string, max: number, windowSeconds: number): Promise<number | null> {
    const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!url || !token) return null;

    try {
        const encoded = encodeURIComponent(key);
        const res = await fetch(`${url}/pipeline`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify([
                ['INCR', encoded],
                ['EXPIRE', encoded, String(windowSeconds), 'NX'],
            ]),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as Array<{ result?: number }>;
        return typeof data?.[0]?.result === 'number' ? data[0].result : null;
    } catch {
        return null;
    }
}

export const createRateLimiter = (options: {
    name: string;
    max: number;
    windowMs: number;
    keyGenerator?: (req: FastifyRequest) => string;
}) => {
    const windowSeconds = Math.max(1, Math.ceil(options.windowMs / 1000));

    return async (request: FastifyRequest, reply: FastifyReply) => {
        const clientKey = options.keyGenerator
            ? options.keyGenerator(request)
            : request.ip || 'unknown';
        const key = `rl:${options.name}:${clientKey}`;

        // 1. Prefer Upstash Redis if configured (shared across serverless instances)
        const redisCount = await checkUpstashRateLimit(key, options.max, windowSeconds);
        let count: number;
        let retryAfter = windowSeconds;

        if (redisCount !== null) {
            count = redisCount;
        } else {
            // 2. Fallback: in-memory sliding window
            const now = Date.now();
            let bucket = buckets.get(key);
            if (!bucket || bucket.resetAt <= now) {
                bucket = { count: 0, resetAt: now + options.windowMs };
                buckets.set(key, bucket);
            }
            bucket.count += 1;
            count = bucket.count;
            retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
        }

        const remaining = Math.max(0, options.max - count);
        reply.header('X-RateLimit-Limit', String(options.max));
        reply.header('X-RateLimit-Remaining', String(remaining));

        if (count > options.max) {
            reply.header('Retry-After', String(retryAfter));
            return reply.code(429).send({
                error: 'Too many requests. Please wait a moment and try again.',
                retryAfterSeconds: retryAfter,
            });
        }
    };
};
