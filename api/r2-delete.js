import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { createR2Client, getR2Config, sendJson } from './_r2.js';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      return resolve(req.body);
    }
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function extractKey(fileUrl, keyParam, publicUrl) {
  if (keyParam) return String(keyParam).replace(/^\/+/, '');
  if (!fileUrl) return null;

  const cleanPublic = publicUrl.replace(/\/+$/, '');
  if (fileUrl.startsWith(cleanPublic + '/')) {
    return decodeURIComponent(fileUrl.slice(cleanPublic.length + 1).split(/[?#]/)[0]);
  }

  try {
    const u = new URL(fileUrl);
    if (u.hostname.endsWith('.r2.dev') || u.hostname.endsWith('.r2.cloudflarestorage.com')) {
      return decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    }
  } catch (_) {
    // not a valid URL
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  try {
    const cfg = getR2Config();
    const body = await readJsonBody(req);
    const key = extractKey(body.url, body.key, cfg.publicUrl);

    if (!key) {
      return sendJson(res, 400, { ok: false, error: 'Valid R2 url or key is required' });
    }

    const s3 = createR2Client(cfg);
    await s3.send(
      new DeleteObjectCommand({
        Bucket: cfg.bucket,
        Key: key
      })
    );

    return sendJson(res, 200, { ok: true, deletedKey: key });
  } catch (err) {
    console.error('R2 delete error:', err);
    return sendJson(res, 500, { ok: false, error: err.message || 'R2 delete failed' });
  }
}
