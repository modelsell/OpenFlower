import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSourceFieldToAgents1755228631944 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`agents\` LIKE 'source'`);
    if (!rows || rows.length === 0) {
      await queryRunner.query(`ALTER TABLE \`agents\` ADD \`source\` varchar(20) NULL DEFAULT 'admin'`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`agents\` LIKE 'source'`);
    if (rows && rows.length > 0) {
      await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`source\``);
    }
  }
}
