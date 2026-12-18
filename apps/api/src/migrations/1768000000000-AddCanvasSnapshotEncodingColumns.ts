import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCanvasSnapshotEncodingColumns1768000000000 implements MigrationInterface {
  name = 'AddCanvasSnapshotEncodingColumns1768000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = async (table: string, column: string) => {
      const rows: any[] = await queryRunner.query(
        `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column],
      );
      const cnt = Number(rows?.[0]?.cnt ?? 0);
      return cnt > 0;
    };

    if (!(await hasColumn('canvas_snapshots', 'stateEncoding'))) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` ADD COLUMN \`stateEncoding\` varchar(16) NOT NULL DEFAULT 'none' AFTER \`state\``);
    }
    if (!(await hasColumn('canvas_snapshots', 'stateVectorEncoding'))) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` ADD COLUMN \`stateVectorEncoding\` varchar(16) NULL AFTER \`stateVector\``);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = async (table: string, column: string) => {
      const rows: any[] = await queryRunner.query(
        `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column],
      );
      const cnt = Number(rows?.[0]?.cnt ?? 0);
      return cnt > 0;
    };

    if (await hasColumn('canvas_snapshots', 'stateVectorEncoding')) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` DROP COLUMN \`stateVectorEncoding\``);
    }
    if (await hasColumn('canvas_snapshots', 'stateEncoding')) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` DROP COLUMN \`stateEncoding\``);
    }
  }
}
