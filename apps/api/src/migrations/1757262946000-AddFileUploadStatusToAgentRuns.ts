import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFileUploadStatusToAgentRuns1757262946000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`agent_runs\` LIKE 'fileUploadStatus'`);
    if (!rows || rows.length === 0) {
      await queryRunner.query(
        `ALTER TABLE \`agent_runs\` ADD \`fileUploadStatus\` int NULL DEFAULT 0 COMMENT '文件上传状态: 0-无文件, 1-上传中, 2-上传完成, 3-上传失败'`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`agent_runs\` LIKE 'fileUploadStatus'`);
    if (rows && rows.length > 0) {
      await queryRunner.query(`ALTER TABLE \`agent_runs\` DROP COLUMN \`fileUploadStatus\``);
    }
  }
}
