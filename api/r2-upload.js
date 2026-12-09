import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { buildObjectKey, createR2Client, getR2Config, sendJson } from './_r2.js';

export const config = {
  api: {
    bodyParser: false
  }
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-File-Name');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  try {
    const cfg = getR2Config();
    const s3 = createR2Client(cfg);

    // GET /api/r2-upload?filename=...&contentType=... -> returns presigned PUT URL (for large files / videos)
    if (req.method === 'GET') {
      const urlObj = new URL(req.url, 'http://localhost');
      const filename = urlObj.searchParams.get('filename') || 'upload.bin';
      const contentType = urlObj.searchParams.get('contentType') || 'application/octet-stream';
      const key = buildObjectKey(cfg.folder, filename);

      const cmd = new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable'
      });

      const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 300 });
      return sendJson(res, 200, {
        ok: true,
        uploadUrl,
        key,
        url: `${cfg.publicUrl}/${key}`
      });
    }

    // POST /api/r2-upload -> proxies binary upload directly to R2 (no browser CORS needed on R2)
    if (req.method === 'POST') {
      const urlObj = new URL(req.url, 'http://localhost');
      const headerName = req.headers['x-file-name'];
      const filename = decodeURIComponent(
        (Array.isArray(headerName) ? headerName[0] : headerName) ||
          urlObj.searchParams.get('filename') ||
          'upload.bin'
      );
      const contentType = req.headers['content-type'] || 'application/octet-stream';
      const body = Buffer.isBuffer(req.body) ? req.body : await readRawBody(req);

      if (!body || body.length === 0) {
        return sendJson(res, 400, { ok: false, error: 'Empty file body' });
      }

      const key = buildObjectKey(cfg.folder, filename);

      await s3.send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: 'public, max-age=31536000, immutable'
        })
      );

      return sendJson(res, 200, {
        ok: true,
        key,
        url: `${cfg.publicUrl}/${key}`
      });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('R2 upload error:', err);
    return sendJson(res, 500, { ok: false, error: err.message || 'R2 upload failed' });
  }
}
