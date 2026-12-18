import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCanvasIdToBalanceLog1778500000000 implements MigrationInterface {
  name = 'AddCanvasIdToBalanceLog1778500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const balanceLogTableExists = await queryRunner.hasTable('balance_log');
    if (!balanceLogTableExists) return;

    const columns = await queryRunner.query(`SHOW COLUMNS FROM \`balance_log\` LIKE 'canvasId'`);
    if (columns.length === 0) {
      await queryRunner.query(
        `ALTER TABLE \`balance_log\` ADD COLUMN \`canvasId\` varchar(64) NULL COMMENT '画布ID (type=CANVAS 时填写，用于汇总聚合)' AFTER \`relatedId\``,
      );
    }

    const indexes = await queryRunner.query(`SHOW INDEX FROM \`balance_log\` WHERE Key_name = 'idx_balance_log_canvasId'`);
    if (indexes.length === 0) {
      await queryRunner.query(`CREATE INDEX \`idx_balance_log_canvasId\` ON \`balance_log\` (\`canvasId\`)`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const balanceLogTableExists = await queryRunner.hasTable('balance_log');
    if (!balanceLogTableExists) return;

    const indexes = await queryRunner.query(`SHOW INDEX FROM \`balance_log\` WHERE Key_name = 'idx_balance_log_canvasId'`);
    if (indexes.length > 0) {
      await queryRunner.query(`DROP INDEX \`idx_balance_log_canvasId\` ON \`balance_log\``);
    }

    const columns = await queryRunner.query(`SHOW COLUMNS FROM \`balance_log\` LIKE 'canvasId'`);
    if (columns.length > 0) {
      await queryRunner.query(`ALTER TABLE \`balance_log\` DROP COLUMN \`canvasId\``);
    }
  }
}
