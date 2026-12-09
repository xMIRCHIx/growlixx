import { S3Client } from '@aws-sdk/client-s3';

export function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME || 'growlix';
  const folder = (process.env.R2_FOLDER || 'growlix').replace(/^\/+|\/+$/g, '');
  const publicUrl = (
    process.env.R2_PUBLIC_URL ||
    process.env.VITE_R2_PUBLIC_URL ||
    'https://pub-3f39d7233e7f4249947ed2f2d505d764.r2.dev'
  ).replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).'
    );
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    folder,
    publicUrl,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`
  };
}

export function createR2Client(cfg = getR2Config()) {
  return new S3Client({
    region: 'auto',
    endpoint: cfg.endpoint,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey
    }
  });
}

export function buildObjectKey(folder, originalName = 'asset') {
  const safeName = String(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName = `${Date.now()}_${safeName}`;
  return folder ? `${folder}/${fileName}` : fileName;
}

export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}
