import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScriptCharacterTables1766597422351 implements MigrationInterface {
  name = 'AddScriptCharacterTables1766597422351';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`script_character\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`name\` varchar(255) NOT NULL COMMENT '角色名称', \`aliases\` json NULL COMMENT '别名列表', \`description\` text NULL COMMENT '角色介绍', \`roleDescription\` text NULL COMMENT '剧情说明/作用', \`appearanceChapterIds\` json NULL COMMENT '出场章节ID列表', \`tags\` json NULL COMMENT '标签(性格、身份等)', \`avatar\` varchar(500) NULL COMMENT '头像URL', \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`script_character_relationship\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`sourceId\` int NOT NULL COMMENT '源角色ID', \`targetId\` int NOT NULL COMMENT '目标角色ID', \`relation\` varchar(255) NOT NULL COMMENT '关系类型', \`description\` text NULL COMMENT '关系描述', \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    // await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`url\` \`url\` text NOT NULL`);
    // await queryRunner.query(`CREATE INDEX \`IDX_01928a19e23cafa03646155014\` ON \`canvas_showcase\` (\`type\`, \`status\`)`);
    // await queryRunner.query(`CREATE INDEX \`idx_canvas_snapshots_canvas\` ON \`canvas_snapshots\` (\`canvasId\`)`);
    // await queryRunner.query(`CREATE INDEX \`IDX_673df256093e454c961c50be9d\` ON \`canvas_tags\` (\`group\`, \`status\`)`);
    // await queryRunner.query(`CREATE INDEX \`IDX_fd6ea9b70ca17180d3fe8e2d12\` ON \`canvas_assets\` (\`category\`)`);
    // await queryRunner.query(`CREATE INDEX \`IDX_b5d9f0882c791e992071d1967c\` ON \`canvas_assets\` (\`nodeType\`)`);
    // await queryRunner.query(`ALTER TABLE \`canvas\` ADD CONSTRAINT \`FK_4bad1aafe396ec2ab28098ba875\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    // await queryRunner.query(`ALTER TABLE \`team\` ADD CONSTRAINT \`FK_49a22109d0b97611c07768e37f1\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(
      `ALTER TABLE \`script_character\` ADD CONSTRAINT \`FK_1d8fa6674ae6fe0cfa63dbca74b\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`script_character_relationship\` ADD CONSTRAINT \`FK_4deecb38af85a80fbbb923f28f2\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`script_character_relationship\` ADD CONSTRAINT \`FK_5b7a4a25a52f4fbe5212d35d04c\` FOREIGN KEY (\`sourceId\`) REFERENCES \`script_character\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`script_character_relationship\` ADD CONSTRAINT \`FK_7f74a2a11f2c86b9ddf3534e87d\` FOREIGN KEY (\`targetId\`) REFERENCES \`script_character\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_character_relationship\` DROP FOREIGN KEY \`FK_7f74a2a11f2c86b9ddf3534e87d\``);
    await queryRunner.query(`ALTER TABLE \`script_character_relationship\` DROP FOREIGN KEY \`FK_5b7a4a25a52f4fbe5212d35d04c\``);
    await queryRunner.query(`ALTER TABLE \`script_character_relationship\` DROP FOREIGN KEY \`FK_4deecb38af85a80fbbb923f28f2\``);
    await queryRunner.query(`ALTER TABLE \`script_character\` DROP FOREIGN KEY \`FK_1d8fa6674ae6fe0cfa63dbca74b\``);
    // await queryRunner.query(`ALTER TABLE \`team\` DROP FOREIGN KEY \`FK_49a22109d0b97611c07768e37f1\``);
    // await queryRunner.query(`ALTER TABLE \`canvas\` DROP FOREIGN KEY \`FK_4bad1aafe396ec2ab28098ba875\``);
    // await queryRunner.query(`DROP INDEX \`IDX_b5d9f0882c791e992071d1967c\` ON \`canvas_assets\``);
    // await queryRunner.query(`DROP INDEX \`IDX_fd6ea9b70ca17180d3fe8e2d12\` ON \`canvas_assets\``);
    // await queryRunner.query(`DROP INDEX \`IDX_673df256093e454c961c50be9d\` ON \`canvas_tags\``);
    // await queryRunner.query(`DROP INDEX \`idx_canvas_snapshots_canvas\` ON \`canvas_snapshots\``);
    // await queryRunner.query(`DROP INDEX \`IDX_01928a19e23cafa03646155014\` ON \`canvas_showcase\``);
    // await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`url\` \`url\` text NULL`);
    await queryRunner.query(`DROP TABLE \`script_character_relationship\``);
    await queryRunner.query(`DROP TABLE \`script_character\``);
  }
}
