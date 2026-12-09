import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand, HeadObjectCommand, PutBucketCorsCommand } from '@aws-sdk/client-s3';

// Load .env manually (no dotenv dependency required)
function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadDotEnv(path.resolve(process.cwd(), '.env'));

const SUPABASE_RAW_URL = (process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_REST_URL = `${SUPABASE_RAW_URL}/rest/v1`;
const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET = process.env.R2_BUCKET_NAME || 'growlix';
const R2_FOLDER = (process.env.R2_FOLDER || 'growlix').replace(/^\/+|\/+$/g, '');
const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL || '').replace(/\/+$/, '');

if (!SUPABASE_RAW_URL || !ANON_KEY || !R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PUBLIC_URL) {
  console.error('Missing required environment variables in .env');
  process.exit(1);
}

const SUPABASE_HEADERS = {
  'Content-Type': 'application/json',
  apikey: ANON_KEY,
  Authorization: `Bearer ${ANON_KEY}`,
  Prefer: 'return=representation'
};

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY
  }
});

const SUPABASE_MEDIA_REGEX = /https?:\/\/[^"'\s]+\.supabase\.co\/storage\/v1\/object\/public\/growlix-media\/[^"'\s)]+/g;

function collectSupabaseUrls(value, set) {
  if (!value) return;
  if (typeof value === 'string') {
    const matches = value.match(SUPABASE_MEDIA_REGEX);
    if (matches) {
      for (const m of matches) set.add(m);
    }
  } else if (Array.isArray(value)) {
    for (const item of value) collectSupabaseUrls(item, set);
  } else if (typeof value === 'object') {
    for (const v of Object.values(value)) collectSupabaseUrls(v, set);
  }
}

function replaceUrlsDeep(value, urlMap) {
  if (typeof value === 'string') {
    let out = value;
    for (const [oldUrl, newUrl] of urlMap.entries()) {
      if (out.includes(oldUrl)) {
        out = out.split(oldUrl).join(newUrl);
      }
    }
    return out;
  }
  if (Array.isArray(value)) {
    return value.map(item => replaceUrlsDeep(item, urlMap));
  }
  if (value && typeof value === 'object') {
    const res = {};
    for (const [k, v] of Object.entries(value)) {
      res[k] = replaceUrlsDeep(v, urlMap);
    }
    return res;
  }
  return value;
}

async function ensureR2Cors() {
  try {
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: R2_BUCKET,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedOrigins: ['*'],
              AllowedMethods: ['GET', 'PUT', 'HEAD'],
              AllowedHeaders: ['*'],
              ExposeHeaders: ['ETag'],
              MaxAgeSeconds: 3600
            }
          ]
        }
      })
    );
    console.log('✓ Configured CORS policy on R2 bucket:', R2_BUCKET);
  } catch (e) {
    console.warn('! Could not set R2 CORS policy automatically:', e.message);
  }
}

async function fetchTable(table) {
  const res = await fetch(`${SUPABASE_REST_URL}/${table}?select=*`, {
    headers: SUPABASE_HEADERS
  });
  if (!res.ok) {
    console.warn(`! Skipping table ${table}: HTTP ${res.status}`);
    return [];
  }
  return res.json();
}

async function objectExistsInR2(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function migrateUrl(oldUrl) {
  const match = oldUrl.match(/\/growlix-media\/([^?#]+)/);
  if (!match) return null;
  const rawFileName = decodeURIComponent(match[1]);
  const safeFileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = R2_FOLDER ? `${R2_FOLDER}/${safeFileName}` : safeFileName;
  const newUrl = `${R2_PUBLIC_URL}/${key}`;

  // Skip re-upload if already migrated
  if (await objectExistsInR2(key)) {
    console.log(`  = Already in R2: ${key}`);
    return newUrl;
  }

  const downloadRes = await fetch(oldUrl);
  if (!downloadRes.ok) {
    throw new Error(`Download failed (${downloadRes.status}) for ${oldUrl}`);
  }
  const contentType = downloadRes.headers.get('content-type') || 'application/octet-stream';
  const arrayBuf = await downloadRes.arrayBuffer();
  const body = Buffer.from(arrayBuf);

  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable'
    })
  );

  // Verify public R2 URL is reachable
  const verifyRes = await fetch(newUrl, { method: 'HEAD' });
  if (!verifyRes.ok) {
    throw new Error(`Uploaded to R2 but public verify returned ${verifyRes.status} for ${newUrl}`);
  }

  console.log(`  ✓ Migrated (${(body.length / 1024).toFixed(1)} KB): ${safeFileName} -> ${newUrl}`);
  return newUrl;
}

async function patchRow(table, id, patchBody) {
  const res = await fetch(`${SUPABASE_REST_URL}/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: SUPABASE_HEADERS,
    body: JSON.stringify(patchBody)
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`PATCH ${table} id=${id} failed (${res.status}): ${txt}`);
  }
}

async function main() {
  console.log('=== Growlix Supabase Storage -> Cloudflare R2 Migration ===');
  await ensureR2Cors();

  const tables = ['growlix_projects', 'growlix_config', 'growlix_ugc'];
  const tableRows = {};
  const uniqueUrls = new Set();

  for (const table of tables) {
    const rows = await fetchTable(table);
    tableRows[table] = rows;
    collectSupabaseUrls(rows, uniqueUrls);
    console.log(`Found ${rows.length} rows in ${table}`);
  }

  console.log(`\nTotal unique Supabase Storage URLs found: ${uniqueUrls.size}`);

  const urlMap = new Map();
  const failed = [];

  for (const oldUrl of uniqueUrls) {
    try {
      const newUrl = await migrateUrl(oldUrl);
      if (newUrl) urlMap.set(oldUrl, newUrl);
    } catch (err) {
      console.error(`  ✗ Failed: ${oldUrl} -> ${err.message}`);
      failed.push({ oldUrl, error: err.message });
    }
  }

  console.log(`\nUpdating Supabase DB rows with new R2 links (${urlMap.size} mapped)...`);
  let updatedRows = 0;

  for (const table of tables) {
    for (const row of tableRows[table]) {
      const beforeStr = JSON.stringify(row);
      const updated = replaceUrlsDeep(row, urlMap);
      const afterStr = JSON.stringify(updated);
      if (beforeStr !== afterStr) {
        const { id, created_at, ...patchBody } = updated;
        await patchRow(table, row.id, patchBody);
        updatedRows++;
        console.log(`  ✓ Updated ${table} row id=${row.id}`);
      }
    }
  }

  console.log('\n=== Migration Summary ===');
  console.log(`Files migrated to R2: ${urlMap.size}`);
  console.log(`Supabase DB rows updated: ${updatedRows}`);
  console.log(`Failures: ${failed.length}`);
  if (failed.length > 0) {
    console.log('Failed items:', failed);
  }
}

main().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
