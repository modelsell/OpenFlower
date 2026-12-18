import * as dotenv from 'dotenv';
import * as path from 'path';
import * as mysql from 'mysql2/promise';
import * as fs from 'fs';

async function run() {
  // Try to load .env file if it exists
  const envPath = path.resolve(__dirname, '../../../../.env');
  if (fs.existsSync(envPath)) {
    console.log(`Loading .env from: ${envPath}`);
    dotenv.config({ path: envPath });
  } else {
    console.log('.env file not found, using process environment variables.');
  }

  const config = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_DATABASE,
  };

  if (!config.host || !config.user || !config.database) {
    console.error('❌ Missing database configuration. Please check DB_HOST, DB_USER, DB_DATABASE environment variables.');
    process.exit(1);
  }

  console.log('Connecting to database...', {
    host: config.host,
    port: config.port,
    user: config.user,
    database: config.database,
  });

  let connection;
  try {
    connection = await mysql.createConnection(config);
    console.log('Connected.');

    const limit = Number(process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS || 10);
    console.log(`Cleaning up snapshots for canvases with more than ${limit} snapshots...`);

    // 1. Find canvases with excess snapshots
    const [rows] = await connection.execute(
      `SELECT canvasId, COUNT(*) as count
       FROM canvas_snapshots
       GROUP BY canvasId
       HAVING count > ?`,
      [limit],
    );

    const targets = rows as { canvasId: string; count: number }[];

    if (targets.length === 0) {
      console.log('✅ No canvases found exceeding the snapshot limit.');
      await connection.end();
      return;
    }

    console.log(`Found ${targets.length} canvases to clean up.`);

    let totalDeleted = 0;

    // 2. Process each canvas
    for (const target of targets) {
      const { canvasId, count } = target;
      console.log(`Processing canvas: ${canvasId} (Total: ${count}, Limit: ${limit})`);

      // Get IDs to keep (newest N)
      // Note: We need to use string interpolation for LIMIT in some mysql versions/drivers if parameters behave oddly,
      // but standard parameter binding usually works for values. However, LIMIT ? sometimes issues in prepared statements depending on driver.
      // We'll try standard binding first.
      const [keepRows] = await connection.query(
        `SELECT id FROM canvas_snapshots
         WHERE canvasId = ?
         ORDER BY createdAt DESC, id DESC
         LIMIT ${limit}`,
        [canvasId],
      );

      const keepIds = (keepRows as any[]).map((r) => r.id);

      if (keepIds.length > 0) {
        // Delete everything else for this canvas
        // Using string construction for IN clause to handle array
        const placeholders = keepIds.map(() => '?').join(',');
        const [result] = await connection.query(
          `DELETE FROM canvas_snapshots
           WHERE canvasId = ?
           AND id NOT IN (${placeholders})`,
          [canvasId, ...keepIds],
        );

        const deletedCount = (result as any).affectedRows;
        console.log(`  - Deleted ${deletedCount} old snapshots.`);
        totalDeleted += deletedCount;
      }
    }

    console.log('------------------------------------------------');
    console.log(`🎉 Cleanup complete. Total snapshots deleted: ${totalDeleted}`);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (connection) await connection.end();
  }
}

run();
