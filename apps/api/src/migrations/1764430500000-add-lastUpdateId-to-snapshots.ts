import { MigrationInterface, QueryRunner } from 'typeorm';

export class addLastUpdateIdToSnapshots1764430500000 implements MigrationInterface {
  name = 'addLastUpdateIdToSnapshots1764430500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      ['canvas_snapshots', 'lastUpdateId'],
    );
    const cnt = Number(rows?.[0]?.cnt ?? 0);
    if (cnt === 0) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` ADD COLUMN \`lastUpdateId\` int NULL`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      ['canvas_snapshots', 'lastUpdateId'],
    );
    const cnt = Number(rows?.[0]?.cnt ?? 0);
    if (cnt > 0) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` DROP COLUMN \`lastUpdateId\``);
    }
  }
}
