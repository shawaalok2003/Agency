// Zero-dependency AWS SigV4 presigned PUT URL generator for AWS S3 and Cloudflare R2.
import crypto from 'crypto';

const hmac = (key: Buffer | string, data: string): Buffer =>
    crypto.createHmac('sha256', key).update(data, 'utf8').digest();

const sha256Hex = (data: string): string =>
    crypto.createHash('sha256').update(data, 'utf8').digest('hex');

const encodeRfc3986 = (str: string): string =>
    encodeURIComponent(str).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export interface S3PresignConfig {
    bucket: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    endpoint?: string; // e.g., https://<account-id>.r2.cloudflarestorage.com
    publicBaseUrl?: string; // e.g., https://files.scopesync.buildsteadstudio.com
}

export const getS3Config = (): S3PresignConfig | null => {
    const bucket = process.env.S3_BUCKET?.trim();
    const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
    if (!bucket || !accessKeyId || !secretAccessKey) return null;

    const endpoint = process.env.S3_ENDPOINT?.trim().replace(/\/+$/, '') || undefined;
    const region = process.env.S3_REGION?.trim() || (endpoint?.includes('r2.cloudflarestorage.com') ? 'auto' : 'us-east-1');
    const publicBaseUrl = process.env.S3_PUBLIC_URL?.trim().replace(/\/+$/, '') || undefined;

    return { bucket, region, accessKeyId, secretAccessKey, endpoint, publicBaseUrl };
};

export const createPresignedPutUrl = (
    config: S3PresignConfig,
    objectKey: string,
    expiresInSeconds = 900
): { uploadUrl: string; publicUrl: string } => {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const service = 's3';
    const credentialScope = `${dateStamp}/${config.region}/${service}/aws4_request`;

    let host: string;
    let basePath: string;
    let protocol = 'https:';

    if (config.endpoint) {
        const parsed = new URL(config.endpoint);
        protocol = parsed.protocol;
        host = parsed.host;
        basePath = `/${config.bucket}`;
    } else {
        host = `${config.bucket}.s3.${config.region}.amazonaws.com`;
        basePath = '';
    }

    const encodedKey = objectKey.split('/').map(encodeRfc3986).join('/');
    const canonicalUri = `${basePath}/${encodedKey}`.replace(/\/{2,}/g, '/');

    const queryParams: Record<string, string> = {
        'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
        'X-Amz-Credential': `${config.accessKeyId}/${credentialScope}`,
        'X-Amz-Date': amzDate,
        'X-Amz-Expires': String(expiresInSeconds),
        'X-Amz-SignedHeaders': 'host',
    };

    const canonicalQuery = Object.keys(queryParams)
        .sort()
        .map((k) => `${encodeRfc3986(k)}=${encodeRfc3986(queryParams[k])}`)
        .join('&');

    const canonicalHeaders = `host:${host}\n`;
    const canonicalRequest = [
        'PUT',
        canonicalUri,
        canonicalQuery,
        canonicalHeaders,
        'host',
        'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
        'AWS4-HMAC-SHA256',
        amzDate,
        credentialScope,
        sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = hmac(`AWS4${config.secretAccessKey}`, dateStamp);
    const kRegion = hmac(kDate, config.region);
    const kService = hmac(kRegion, service);
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

    const uploadUrl = `${protocol}//${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
    const publicUrl = config.publicBaseUrl
        ? `${config.publicBaseUrl}/${encodedKey}`
        : `${protocol}//${host}${canonicalUri}`;

    return { uploadUrl, publicUrl };
};
