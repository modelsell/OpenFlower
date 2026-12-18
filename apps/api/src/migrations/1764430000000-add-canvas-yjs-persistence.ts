import { MigrationInterface, QueryRunner } from 'typeorm';

export class addCanvasYjsPersistence1764430000000 implements MigrationInterface {
  name = 'addCanvasYjsPersistence1764430000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS \`canvas_updates\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`createdAt\` datetime DEFAULT CURRENT_TIMESTAMP,
        \`canvasId\` varchar(128) NOT NULL,
        \`update\` longblob NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_canvas_updates_canvas\` (\`canvasId\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
    );

    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS \`canvas_snapshots\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`createdAt\` datetime DEFAULT CURRENT_TIMESTAMP,
        \`canvasId\` varchar(128) NOT NULL,
        \`state\` longblob NOT NULL,
        \`stateVector\` longblob NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_canvas_snapshots_canvas\` (\`canvasId\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
    );
    const hasColumn = async (table: string, column: string) => {
      const rows: any[] = await queryRunner.query(
        `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column],
      );
      const cnt = Number(rows?.[0]?.cnt ?? 0);
      return cnt > 0;
    };
    if (!(await hasColumn('canvas_snapshots', 'state'))) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` ADD COLUMN \`state\` longblob NOT NULL`);
    }
    if (!(await hasColumn('canvas_snapshots', 'stateVector'))) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` ADD COLUMN \`stateVector\` longblob NULL`);
    }
    if (await hasColumn('canvas_snapshots', 'version')) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` DROP COLUMN \`version\``);
    }
    if (await hasColumn('canvas_snapshots', 'streamCursor')) {
      await queryRunner.query(`ALTER TABLE \`canvas_snapshots\` DROP COLUMN \`streamCursor\``);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`canvas_updates\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`canvas_snapshots\``);
  }
}
