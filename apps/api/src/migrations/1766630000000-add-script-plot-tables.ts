import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScriptPlotTables1766630000000 implements MigrationInterface {
  name = 'AddScriptPlotTables1766630000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // script_worldview
    await queryRunner.query(
      `CREATE TABLE \`script_worldview\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`title\` varchar(255) NOT NULL COMMENT '世界观标题/名称', \`content\` text NOT NULL COMMENT '世界观内容详情', \`category\` varchar(50) NOT NULL DEFAULT 'General' COMMENT '分类(如: 地理, 魔法, 历史)', \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );

    // script_storyline
    await queryRunner.query(
      `CREATE TABLE \`script_storyline\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`title\` varchar(255) NOT NULL COMMENT '故事线标题', \`description\` text NULL COMMENT '故事线简介', \`type\` varchar(20) NOT NULL DEFAULT 'main' COMMENT '类型: main(主线), side(支线)', \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );

    // script_event
    await queryRunner.query(
      `CREATE TABLE \`script_event\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`storylineId\` int NULL COMMENT '所属故事线ID', \`parentId\` int NULL COMMENT '父级事件ID (用于层级结构)', \`title\` varchar(255) NOT NULL COMMENT '事件标题', \`description\` text NULL COMMENT '事件描述/摘要', \`plotDevelopment\` text NULL COMMENT '剧情发展(详细内容)', \`type\` varchar(20) NOT NULL DEFAULT 'event' COMMENT '类型: key_event(关键事件), event(普通事件)', \`order\` int NOT NULL DEFAULT '0' COMMENT '排序', \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );

    // Foreign Keys
    await queryRunner.query(
      `ALTER TABLE \`script_worldview\` ADD CONSTRAINT \`FK_script_worldview_scriptId\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`script_storyline\` ADD CONSTRAINT \`FK_script_storyline_scriptId\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`script_event\` ADD CONSTRAINT \`FK_script_event_scriptId\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`script_event\` ADD CONSTRAINT \`FK_script_event_storylineId\` FOREIGN KEY (\`storylineId\`) REFERENCES \`script_storyline\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`script_event\` ADD CONSTRAINT \`FK_script_event_parentId\` FOREIGN KEY (\`parentId\`) REFERENCES \`script_event\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_event\` DROP FOREIGN KEY \`FK_script_event_parentId\``);
    await queryRunner.query(`ALTER TABLE \`script_event\` DROP FOREIGN KEY \`FK_script_event_storylineId\``);
    await queryRunner.query(`ALTER TABLE \`script_event\` DROP FOREIGN KEY \`FK_script_event_scriptId\``);
    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP FOREIGN KEY \`FK_script_storyline_scriptId\``);
    await queryRunner.query(`ALTER TABLE \`script_worldview\` DROP FOREIGN KEY \`FK_script_worldview_scriptId\``);

    await queryRunner.query(`DROP TABLE \`script_event\``);
    await queryRunner.query(`DROP TABLE \`script_storyline\``);
    await queryRunner.query(`DROP TABLE \`script_worldview\``);
  }
}
