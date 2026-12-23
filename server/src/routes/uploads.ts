import { FastifyInstance } from 'fastify';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../index';
import { authenticate, getTenantContext } from '../utils/auth';
import { createPresignedPutUrl, getS3Config } from '../utils/s3Presign';

const ALLOWED_MIME_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/pdf',
    'video/mp4',
    'application/zip',
    'application/x-zip-compressed',
]);

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

const presignSchema = z.object({
    projectId: z.string().min(1, 'projectId is required'),
    filename: z.string().trim().min(1).max(180),
    contentType: z.string().trim().min(1).max(100),
    fileSize: z.coerce.number().int().positive().max(MAX_FILE_SIZE_BYTES, 'File size exceeds 50 MB limit'),
});

const sanitizeFilename = (name: string): string =>
    name
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100) || 'file';

export async function uploadRoutes(server: FastifyInstance) {
    server.get('/uploads/status', { preHandler: [authenticate] }, async () => {
        const cfg = getS3Config();
        return {
            configured: Boolean(cfg),
            provider: cfg?.endpoint?.includes('r2.cloudflarestorage.com') ? 'cloudflare-r2' : cfg ? 'aws-s3' : null,
            maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
            allowedTypes: Array.from(ALLOWED_MIME_TYPES),
        };
    });

    server.post('/uploads/presign', { preHandler: [authenticate] }, async (request, reply) => {
        const ctx = getTenantContext((request as any).user);
        const cfg = getS3Config();
        if (!cfg) {
            return reply.code(503).send({
                error: 'Direct file storage is not configured yet. Set S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (and optional S3_ENDPOINT / S3_PUBLIC_URL for Cloudflare R2), or paste an external deliverable URL.',
            });
        }

        const parsed = presignSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.code(400).send({ error: parsed.error.errors[0]?.message || 'Invalid upload request' });
        }

        if (!ALLOWED_MIME_TYPES.has(parsed.data.contentType.toLowerCase())) {
            return reply.code(400).send({ error: 'Unsupported file type. Upload PNG, JPG, WebP, GIF, PDF, MP4, or ZIP.' });
        }

        const project = await prisma.project.findFirst({
            where: {
                id: parsed.data.projectId,
                OR: [
                    { companyName: ctx.tenantKey },
                    { userId: ctx.userId },
                ],
            },
            select: { id: true },
        });
        if (!project) {
            return reply.code(404).send({ error: 'Project not found' });
        }

        const safeTenant = ctx.tenantKey.replace(/[^a-z0-9_-]/gi, '-').slice(0, 40);
        const safeName = sanitizeFilename(parsed.data.filename);
        const storageKey = `workspaces/${safeTenant}/projects/${project.id}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName}`;
        const { uploadUrl, publicUrl } = createPresignedPutUrl(cfg, storageKey, 900);

        return {
            uploadUrl,
            publicUrl,
            storageKey,
            expiresInSeconds: 900,
        };
    });
}
