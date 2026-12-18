import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScriptSynopsis1766568232200 implements MigrationInterface {
  name = 'AddScriptSynopsis1766568232200';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // await queryRunner.query(`DROP INDEX \`FK_b10956ef938a97f2b4bbe14c429\` ON \`script_chapter\``);
    // await queryRunner.query(
    //   `CREATE TABLE \`script_synopsis\` (\`id\` int NOT NULL AUTO_INCREMENT, \`scriptId\` int NOT NULL COMMENT '剧本ID', \`startChapterId\` int NULL COMMENT '起始章ID', \`endChapterId\` int NULL COMMENT '结束章ID', \`oneLine\` varchar(255) NULL COMMENT '一句话梗概', \`plotDetail\` longtext NULL COMMENT '详细剧情', \`keyEvents\` longtext NULL COMMENT '关键事件', \`characters\` longtext NULL COMMENT '出场角色清单', \`scenes\` longtext NULL COMMENT '出现场景', \`props\` longtext NULL COMMENT '出现道具', \`other\` longtext NULL COMMENT '其他', \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL COMMENT '删除时间', PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    // );
    // await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`url\` \`url\` text NOT NULL`);
    // await queryRunner.query(`CREATE INDEX \`IDX_01928a19e23cafa03646155014\` ON \`canvas_showcase\` (\`type\`, \`status\`)`);
    // await queryRunner.query(`CREATE INDEX \`IDX_673df256093e454c961c50be9d\` ON \`canvas_tags\` (\`group\`, \`status\`)`);
    // await queryRunner.query(`CREATE INDEX \`idx_canvas_snapshots_canvas\` ON \`canvas_snapshots\` (\`canvasId\`)`);
    // await queryRunner.query(`CREATE INDEX \`IDX_fd6ea9b70ca17180d3fe8e2d12\` ON \`canvas_assets\` (\`category\`)`);
    // await queryRunner.query(`CREATE INDEX \`IDX_b5d9f0882c791e992071d1967c\` ON \`canvas_assets\` (\`nodeType\`)`);
    // await queryRunner.query(
    //   `ALTER TABLE \`canvas\` ADD CONSTRAINT \`FK_4bad1aafe396ec2ab28098ba875\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    // );
    // await queryRunner.query(
    //   `ALTER TABLE \`team\` ADD CONSTRAINT \`FK_49a22109d0b97611c07768e37f1\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    // );
    // await queryRunner.query(
    //   `ALTER TABLE \`script_chapter\` ADD CONSTRAINT \`FK_b10956ef938a97f2b4bbe14c429\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    // );
    // await queryRunner.query(
    //   `ALTER TABLE \`script_synopsis\` ADD CONSTRAINT \`FK_dac317e8cda2c29a40f5e8180b1\` FOREIGN KEY (\`scriptId\`) REFERENCES \`script\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    // );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_synopsis\` DROP FOREIGN KEY \`FK_dac317e8cda2c29a40f5e8180b1\``);
    await queryRunner.query(`ALTER TABLE \`script_chapter\` DROP FOREIGN KEY \`FK_b10956ef938a97f2b4bbe14c429\``);
    await queryRunner.query(`ALTER TABLE \`team\` DROP FOREIGN KEY \`FK_49a22109d0b97611c07768e37f1\``);
    await queryRunner.query(`ALTER TABLE \`canvas\` DROP FOREIGN KEY \`FK_4bad1aafe396ec2ab28098ba875\``);
    await queryRunner.query(`DROP INDEX \`IDX_b5d9f0882c791e992071d1967c\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_fd6ea9b70ca17180d3fe8e2d12\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`idx_canvas_snapshots_canvas\` ON \`canvas_snapshots\``);
    await queryRunner.query(`DROP INDEX \`IDX_673df256093e454c961c50be9d\` ON \`canvas_tags\``);
    await queryRunner.query(`DROP INDEX \`IDX_01928a19e23cafa03646155014\` ON \`canvas_showcase\``);
    await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`url\` \`url\` text NULL`);
    await queryRunner.query(`DROP TABLE \`script_synopsis\``);
    await queryRunner.query(`CREATE INDEX \`FK_b10956ef938a97f2b4bbe14c429\` ON \`script_chapter\` (\`scriptId\`)`);
  }
}
