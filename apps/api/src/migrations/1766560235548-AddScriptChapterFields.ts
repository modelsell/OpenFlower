import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScriptChapterFields1766560235548 implements MigrationInterface {
  name = 'AddScriptChapterFields1766560235548';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasChapterNo: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`script_chapter\` LIKE 'chapterNo'`);
    if (!hasChapterNo || hasChapterNo.length === 0) {
      await queryRunner.query(`ALTER TABLE \`script_chapter\` ADD \`chapterNo\` int NULL COMMENT '章节数字ID（从标题解析）'`);
    }
    const hasWordCount: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`script_chapter\` LIKE 'wordCount'`);
    if (!hasWordCount || hasWordCount.length === 0) {
      await queryRunner.query(`ALTER TABLE \`script_chapter\` ADD \`wordCount\` int NOT NULL COMMENT '字数' DEFAULT '0'`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasWordCount: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`script_chapter\` LIKE 'wordCount'`);
    if (hasWordCount && hasWordCount.length > 0) {
      await queryRunner.query(`ALTER TABLE \`script_chapter\` DROP COLUMN \`wordCount\``);
    }
    const hasChapterNo: any[] = await queryRunner.query(`SHOW COLUMNS FROM \`script_chapter\` LIKE 'chapterNo'`);
    if (hasChapterNo && hasChapterNo.length > 0) {
      await queryRunner.query(`ALTER TABLE \`script_chapter\` DROP COLUMN \`chapterNo\``);
    }
  }
}
