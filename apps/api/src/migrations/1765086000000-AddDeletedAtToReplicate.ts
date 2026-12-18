import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeletedAtToReplicate1765086000000 implements MigrationInterface {
  name = 'AddDeletedAtToReplicate1765086000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasTable = await queryRunner.hasTable('replicate');
    if (hasTable) {
      const table = await queryRunner.getTable('replicate');
      const exists = table.columns.some((c) => c.name === 'deletedAt');
      if (!exists) {
        await queryRunner.query("ALTER TABLE `replicate` ADD `deletedAt` datetime NULL COMMENT '软删除时间'");
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasTable = await queryRunner.hasTable('replicate');
    if (hasTable) {
      const table = await queryRunner.getTable('replicate');
      const exists = table.columns.some((c) => c.name === 'deletedAt');
      if (exists) {
        await queryRunner.query('ALTER TABLE `replicate` DROP COLUMN `deletedAt`');
      }
    }
  }
}
