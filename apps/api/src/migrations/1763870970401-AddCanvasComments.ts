import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCanvasComments1763870970401 implements MigrationInterface {
  name = 'AddCanvasComments1763870970401';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS \`canvas_comment\` (\`id\` int NOT NULL AUTO_INCREMENT, \`threadId\` int NOT NULL, \`authorId\` int NOT NULL, \`content\` longtext NOT NULL, \`mentions\` json NULL, \`replyToCommentId\` int NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, INDEX \`IDX_cdff5dde462ed0b35dd25a90c7\` (\`threadId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS \`canvas_comment_thread\` (\`id\` int NOT NULL AUTO_INCREMENT, \`canvasId\` varchar(64) NOT NULL, \`x\` int NOT NULL, \`y\` int NOT NULL, \`createdBy\` int NULL, \`resolved\` tinyint NULL DEFAULT '0', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, INDEX \`IDX_e92faee904bc0ebd8f1177ecf7\` (\`canvasId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`canvas_comment_thread\``);
    await queryRunner.query(`DROP TABLE \`canvas_comment\``);
  }
}
