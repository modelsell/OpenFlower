import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCommentThreadNodeId1763873717199 implements MigrationInterface {
  name = 'AddCommentThreadNodeId1763873717199';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: any[] = await queryRunner.query(
      `SELECT COUNT(*) as c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'canvas_comment_thread' AND COLUMN_NAME = 'nodeId'`,
    );
    const exists = Array.isArray(rows) ? Number((rows[0] as any)?.c || 0) > 0 : false;
    if (!exists) {
      await queryRunner.query(`ALTER TABLE \`canvas_comment_thread\` ADD \`nodeId\` varchar(64) NULL`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`canvas_comment_thread\` DROP COLUMN \`nodeId\``);
  }
}
