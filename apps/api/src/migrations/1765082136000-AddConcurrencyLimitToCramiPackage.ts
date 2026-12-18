import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddConcurrencyLimitToCramiPackage1765082136000 implements MigrationInterface {
  name = 'AddConcurrencyLimitToCramiPackage1765082136000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.hasTable('crami_package');
    if (tableExists) {
      const table = await queryRunner.getTable('crami_package');
      const hasColumn = table.columns.some((c) => c.name === 'concurrencyLimit');
      if (!hasColumn) {
        await queryRunner.query(
          "ALTER TABLE `crami_package` ADD `concurrencyLimit` int NULL COMMENT '套餐并发限制，0或NULL表示使用全局默认' DEFAULT 0",
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableExists = await queryRunner.hasTable('crami_package');
    if (tableExists) {
      const table = await queryRunner.getTable('crami_package');
      const hasColumn = table.columns.some((c) => c.name === 'concurrencyLimit');
      if (hasColumn) {
        await queryRunner.query('ALTER TABLE `crami_package` DROP COLUMN `concurrencyLimit`');
      }
    }
  }
}
