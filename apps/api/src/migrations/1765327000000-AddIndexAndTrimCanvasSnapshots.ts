import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIndexAndTrimCanvasSnapshots1765327000000 implements MigrationInterface {
  name = 'AddIndexAndTrimCanvasSnapshots1765327000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasIdxRows: any[] = await queryRunner.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      ['canvas_snapshots', 'IDX_canvas_snapshots_canvas_createdAt'],
    );
    const hasIdx = Number(hasIdxRows?.[0]?.cnt ?? 0) > 0;
    if (!hasIdx) {
      await queryRunner.query(`CREATE INDEX \`IDX_canvas_snapshots_canvas_createdAt\` ON \`canvas_snapshots\` (\`canvasId\`, \`createdAt\`)`);
    }

    const keepRows = await queryRunner.query(`SELECT COALESCE(NULLIF(?, ''), '10') AS n`, [
      String(process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS || ''),
    ]);
    const keep = Number(keepRows?.[0]?.n || 10) || 10;
    const idsRows: Array<{ canvasId: string }> = await queryRunner.query(`SELECT DISTINCT canvasId FROM \`canvas_snapshots\``);
    for (const row of idsRows) {
      const cid = String(row.canvasId);
      const delIds: Array<{ id: number }> = await queryRunner.query(
        `SELECT id FROM \`canvas_snapshots\` WHERE canvasId = ? ORDER BY \`createdAt\` DESC, \`id\` DESC LIMIT 100000 OFFSET ?`,
        [cid, keep],
      );
      const ids = (delIds || []).map((it: any) => Number(it.id)).filter((x) => x > 0);
      if (ids.length) {
        // 分批删除避免锁表过长
        const batch = 500;
        for (let i = 0; i < ids.length; i += batch) {
          const sub = ids.slice(i, i + batch);
          await queryRunner.query(`DELETE FROM \`canvas_snapshots\` WHERE id IN (${sub.map(() => '?').join(',')})`, sub);
        }
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasIdxRows: any[] = await queryRunner.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      ['canvas_snapshots', 'IDX_canvas_snapshots_canvas_createdAt'],
    );
    const hasIdx = Number(hasIdxRows?.[0]?.cnt ?? 0) > 0;
    if (hasIdx) {
      await queryRunner.query(`DROP INDEX \`IDX_canvas_snapshots_canvas_createdAt\` ON \`canvas_snapshots\``);
    }
  }
}
