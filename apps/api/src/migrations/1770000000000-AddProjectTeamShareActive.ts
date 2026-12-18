import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProjectTeamShareActive1770000000000 implements MigrationInterface {
  name = 'AddProjectTeamShareActive1770000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`canvas_project\` ADD \`teamShareActive\` tinyint NOT NULL DEFAULT 1 COMMENT '团队共享开关: 0=私有, 1=团队可见'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`canvas_project\` DROP COLUMN \`teamShareActive\``);
  }
}
