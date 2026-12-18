import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMultiLanguageToPackage1766600000000 implements MigrationInterface {
  name = 'AddMultiLanguageToPackage1766600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 添加英文名称字段
    await queryRunner.query(`
      ALTER TABLE \`crami_package\`
      ADD COLUMN \`name_en\` VARCHAR(255) NULL COMMENT '套餐名称(英文)' AFTER \`name\`
    `);

    // 添加英文描述字段
    await queryRunner.query(`
      ALTER TABLE \`crami_package\`
      ADD COLUMN \`des_en\` TEXT NULL COMMENT '套餐介绍详细信息(英文)' AFTER \`des\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`crami_package\` DROP COLUMN \`des_en\``);
    await queryRunner.query(`ALTER TABLE \`crami_package\` DROP COLUMN \`name_en\``);
  }
}
