/**
 * 历史数据回填脚本
 * 作用：扫描 balance_log 表中 canvasId 为空但 remark 含画布名的记录，
 *       从 remark 中解析画布名，关联 canvas 表，回填 canvasId 字段。
 *
 * 使用方法：
 *   cd service
 *   node scripts/backfill-canvasid.js .env
 */

const path = require('path');
const fs = require('fs');

// ── 1. 读取 .env ─────────────────────────────────────────────────────────────
const envPath = process.argv[2] || path.resolve(__dirname, '../.env');
if (!fs.existsSync(envPath)) {
  console.error(`[ERROR] .env 文件不存在: ${envPath}`);
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx < 0) continue;
  env[trimmed.slice(0, eqIdx).trim()] = trimmed.slice(eqIdx + 1).trim();
}

console.log(`[INFO] 连接数据库: ${env.DB_USER}@${env.DB_HOST}:${env.DB_PORT}/${env.DB_DATABASE}`);

// ── 2. 创建 MySQL 连接 ────────────────────────────────────────────────────────
let mysql2;
try {
  mysql2 = require('mysql2/promise');
} catch (e) {
  console.error('[ERROR] 缺少 mysql2 依赖，请先安装：npm install mysql2');
  process.exit(1);
}

function parseCanvasName(remark) {
  if (!remark) return null;
  let m = remark.match(/【画布[:：]([^】]+)】/);
  if (m) return m[1].trim();
  m = remark.match(/\[画布[：:]\s*([^\]]+)\]/);
  if (m) return m[1].trim();
  return null;
}

async function run() {
  const conn = await mysql2.createConnection({
    host: env.DB_HOST, port: parseInt(env.DB_PORT || '3306', 10),
    user: env.DB_USER, password: env.DB_PASS, database: env.DB_DATABASE,
    charset: 'utf8mb4',
  });

  try {
    const [rows] = await conn.execute(
      `SELECT id, userId, remark FROM balance_log
       WHERE canvasId IS NULL
         AND (remark LIKE '%【画布%' OR remark LIKE '%[画布%')
       ORDER BY id ASC`
    );

    console.log(`[INFO] 找到 ${rows.length} 条待回填记录`);
    if (rows.length === 0) {
      console.log('[INFO] 无需回填，退出。');
      return;
    }

    let updated = 0, skipped = 0, notFound = 0;

    for (const row of rows) {
      const canvasName = parseCanvasName(row.remark);
      if (!canvasName) { skipped++; continue; }

      const [canvases] = await conn.execute(
        `SELECT canvasId FROM canvas WHERE title = ? AND userId = ? LIMIT 1`,
        [canvasName, row.userId]
      );

      if (!canvases.length || !canvases[0].canvasId) { notFound++; continue; }

      await conn.execute(
        `UPDATE balance_log SET canvasId = ? WHERE id = ?`,
        [canvases[0].canvasId, row.id]
      );
      updated++;

      if (updated % 100 === 0) {
        console.log(`[INFO] 已处理 ${updated + skipped + notFound} / ${rows.length} 条...`);
      }
    }

    console.log('\n[DONE] 回填完成：');
    console.log(`  ✅ 成功更新：${updated} 条`);
    console.log(`  ⏭  跳过（无法解析画布名）：${skipped} 条`);
    console.log(`  ❌ 未找到对应画布（可能已删除）：${notFound} 条`);
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
