import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStorylineTaskType1766708104502 implements MigrationInterface {
  name = 'AddStorylineTaskType1766708104502';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`script_task\` CHANGE \`type\` \`type\` enum ('SYNOPSIS', 'KEY_EVENT', 'STORYLINE') NOT NULL COMMENT '任务类型'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_task\` CHANGE \`type\` \`type\` enum ('SYNOPSIS', 'KEY_EVENT') NOT NULL COMMENT '任务类型'`);
  }
}
