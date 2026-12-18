import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateStorylineTypeLength1766703378940 implements MigrationInterface {
  name = 'UpdateStorylineTypeLength1766703378940';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_task\` CHANGE \`type\` \`type\` enum ('SYNOPSIS', 'KEY_EVENT') NOT NULL COMMENT '任务类型'`);
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` MODIFY \`type\` varchar(50) NOT NULL COMMENT '类型: main, side, key_event , event' DEFAULT 'main'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` MODIFY \`type\` varchar(20) NOT NULL COMMENT '类型: main, side, key_event , event' DEFAULT 'main'`,
    );
    await queryRunner.query(`ALTER TABLE \`script_task\` CHANGE \`type\` \`type\` enum ('SYNOPSIS') NOT NULL COMMENT '任务类型'`);
  }
}
