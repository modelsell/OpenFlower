import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateScriptStorylineHierarchy1766630000001 implements MigrationInterface {
  name = 'UpdateScriptStorylineHierarchy1766630000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add parentId column
    await queryRunner.query(`ALTER TABLE \`script_storyline\` ADD \`parentId\` int NULL COMMENT '父级故事线ID'`);

    // Add Foreign Key
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` ADD CONSTRAINT \`FK_script_storyline_parentId\` FOREIGN KEY (\`parentId\`) REFERENCES \`script_storyline\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    // Update type column comment to reflect new hierarchy options
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` MODIFY \`type\` varchar(20) NOT NULL DEFAULT 'main' COMMENT '类型: main(主线), side(支线), storyline(故事线)'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP FOREIGN KEY \`FK_script_storyline_parentId\``);
    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP COLUMN \`parentId\``);
    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` MODIFY \`type\` varchar(20) NOT NULL DEFAULT 'main' COMMENT '类型: main(主线), side(支线)'`,
    );
  }
}
