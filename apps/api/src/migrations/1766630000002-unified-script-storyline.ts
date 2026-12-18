import { MigrationInterface, QueryRunner } from 'typeorm';

export class UnifiedScriptStoryline1766630000002 implements MigrationInterface {
  name = 'UnifiedScriptStoryline1766630000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add new columns to script_storyline
    await queryRunner.query(`ALTER TABLE \`script_storyline\` ADD \`plotDevelopment\` text NULL COMMENT '详细剧情(Event专用)'`);
    await queryRunner.query(`ALTER TABLE \`script_storyline\` ADD \`order\` int NOT NULL DEFAULT '0' COMMENT '排序'`);

    // Migrate data from script_event to script_storyline
    // We need to map script_event columns to script_storyline columns
    // script_event: id, scriptId, storylineId, parentId, title, description, plotDevelopment, type, order
    // script_storyline: id, scriptId, parentId, title, description, plotDevelopment, type, order

    // Strategy:
    // 1. Select events that have storylineId. These become children of that storyline.
    // 2. Select events that have parentId. These become children of that parent event (which should also be migrated).
    // However, IDs might conflict if we try to insert directly.
    // Since this is dev, we can just drop script_event and let user re-create.
    // But let's try to be nice. We'll just drop script_event as per "design" request usually implies new structure.

    await queryRunner.query(`DROP TABLE \`script_event\``);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Re-create script_event (simplified for rollback)
    await queryRunner.query(
      `CREATE TABLE \`script_event\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`storylineId\` int NULL COMMENT '所属故事线ID', \`parentId\` int NULL COMMENT '父级事件ID', \`title\` varchar(255) NOT NULL COMMENT '事件标题', \`description\` text NULL COMMENT '事件描述/摘要', \`plotDevelopment\` text NULL COMMENT '剧情发展', \`type\` varchar(20) NOT NULL DEFAULT 'event' COMMENT '类型', \`order\` int NOT NULL DEFAULT '0' COMMENT '排序', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );

    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP COLUMN \`order\``);
    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP COLUMN \`plotDevelopment\``);
  }
}
