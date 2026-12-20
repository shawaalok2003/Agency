import { FastifyReply, FastifyRequest } from 'fastify';

interface RateBucket {
    count: number;
    resetAt: number;
}

const buckets = new Map<string, RateBucket>();

// Periodically purge expired buckets to prevent memory growth
const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
        if (bucket.resetAt <= now) {
            buckets.delete(key);
        }
    }
}, 5 * 60 * 1000);
cleanupInterval.unref?.();

/**
 * Lightweight in-memory sliding-window rate limiter.
 * Note: For horizontally scaled / multi-region serverless deployments,
 * back this with a shared store (e.g., Upstash Redis or edge WAF rules).
 */
export const createRateLimiter = (options: {
    name: string;
    max: number;
    windowMs: number;
    keyGenerator?: (req: FastifyRequest) => string;
}) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        const clientKey = options.keyGenerator
            ? options.keyGenerator(request)
            : (request.ip || 'unknown');
        const key = `${options.name}:${clientKey}`;
        const now = Date.now();

        let bucket = buckets.get(key);
        if (!bucket || bucket.resetAt <= now) {
            bucket = { count: 0, resetAt: now + options.windowMs };
            buckets.set(key, bucket);
        }

        bucket.count += 1;
        const remaining = Math.max(0, options.max - bucket.count);
        reply.header('X-RateLimit-Limit', String(options.max));
        reply.header('X-RateLimit-Remaining', String(remaining));

        if (bucket.count > options.max) {
            const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
            reply.header('Retry-After', String(retryAfter));
            return reply.code(429).send({
                error: 'Too many requests. Please wait a moment and try again.',
                retryAfterSeconds: retryAfter,
            });
        }
    };
};
