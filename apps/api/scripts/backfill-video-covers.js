require('dotenv').config({ path: '.env' });
const { DataSource } = require('typeorm');
const axios = require('axios');
const OSS = require('ali-oss');

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { limit: 0, batch: 20, dry: false, offset: 0, verbose: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--limit') out.limit = Number(args[++i] || 0);
    else if (a === '--batch') out.batch = Number(args[++i] || 20);
    else if (a === '--offset') out.offset = Number(args[++i] || 0);
    else if (a === '--dry') out.dry = true;
    else if (a === '--verbose') out.verbose = true;
  }
  if (!Number.isFinite(out.batch) || out.batch <= 0) out.batch = 20;
  if (!Number.isFinite(out.offset) || out.offset < 0) out.offset = 0;
  if (!Number.isFinite(out.limit) || out.limit < 0) out.limit = 0;
  return out;
}

function buildSnapshotUrl(videoUrl) {
  const sep = videoUrl.includes('?') ? '&' : '?';
  return `${videoUrl}${sep}x-oss-process=video/snapshot,t_1000,f_jpg,w_480,m_fast`;
}

async function fetchConfigMap(ds) {
  const keys = [
    'aliOssRegion',
    'aliOssBucket',
    'aliOssAccessKeyId',
    'aliOssAccessKeySecret',
    'aliOssAcceleratedDomain',
  ];
  const rows = await ds.query(
    `SELECT configKey, configVal FROM config WHERE configKey IN (${keys.map(() => '?').join(',')})`,
    keys,
  );
  const map = {};
  for (const r of rows) {
    map[String(r.configKey || '')] = String(r.configVal || '');
  }
  return map;
}

function buildOssClient(cfg) {
  return new OSS({
    region: cfg.aliOssRegion,
    accessKeyId: cfg.aliOssAccessKeyId,
    accessKeySecret: cfg.aliOssAccessKeySecret,
    bucket: cfg.aliOssBucket,
    secure: true,
    timeout: 180000,
  });
}

function withAccel(url, accel) {
  if (!accel) return url;
  const host = /^http(s)?:\/\//.test(accel) ? accel : `https://${accel}`;
  return url.replace(/(http[s]?:\/\/)[^\/\s]*/, host);
}

async function uploadSnapshotToOss(client, accel, snapshotUrl, key) {
  const resp = await axios.get(snapshotUrl, { responseType: 'arraybuffer', timeout: 180000 });
  const buffer = Buffer.from(resp.data);
  const result = await client.put(key, buffer, { headers: { 'x-oss-object-acl': 'public-read' } });
  const url = result && result.url ? result.url : `https://${client.options.bucket}.${client.options.region}.aliyuncs.com/${key}`;
  return withAccel(url, accel);
}

async function main() {
  const args = parseArgs();
  const ds = new DataSource({
    type: 'mysql',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    host: process.env.DB_HOST,
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_DATABASE,
    charset: 'utf8mb4',
    timezone: '+08:00',
  });
  await ds.initialize();

  const cfgMap = await fetchConfigMap(ds);
  const required = ['aliOssRegion', 'aliOssBucket', 'aliOssAccessKeyId', 'aliOssAccessKeySecret'];
  for (const k of required) {
    if (!cfgMap[k]) throw new Error(`Missing config ${k} in config table`);
  }
  const client = buildOssClient(cfgMap);
  const accel = cfgMap.aliOssAcceleratedDomain || '';

  let processed = 0;
  let updated = 0;
  let offset = args.offset;

  while (true) {
    const rows = await ds.query(
      `SELECT id, video_url FROM luma_video
       WHERE isDelete = 0
         AND video_url IS NOT NULL
         AND (cover_url IS NULL OR cover_url = '')
       ORDER BY id ASC
       LIMIT ? OFFSET ?`,
      [args.batch, offset],
    );
    if (!rows.length) break;

    for (const row of rows) {
      processed++;
      const videoUrl = String(row.video_url || '').trim();
      if (!videoUrl) continue;
      const snapshotUrl = buildSnapshotUrl(videoUrl);
      const key = `video-cover/cover_${row.id}_${Date.now()}.jpg`;
        if (args.dry) {
          if (args.verbose) console.log(`[dry] id=${row.id} video=${videoUrl} snapshot=${snapshotUrl} key=${key}`);
          continue;
        }
        try {
          const coverUrl = await uploadSnapshotToOss(client, accel, snapshotUrl, key);
          if (coverUrl) {
            await ds.query(`UPDATE luma_video SET cover_url = ? WHERE id = ?`, [coverUrl, row.id]);
            updated++;
            if (args.verbose) console.log(`[ok] id=${row.id} cover=${coverUrl}`);
          }
        } catch (err) {
          console.warn(`[fail] id=${row.id} err=${String(err && err.message ? err.message : err)}`);
        }
      }

      offset += rows.length;
      console.log(`[batch] processed=${processed} updated=${updated}`);
      if (args.limit && processed >= args.limit) break;
    }

  console.log(`done processed=${processed} updated=${updated}`);
  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
