import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSynopsisIdsToStoryline1766705885572 implements MigrationInterface {
  name = 'AddSynopsisIdsToStoryline1766705885572';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`script_storyline\` ADD \`synopsisIds\` text NULL COMMENT '关联的梗概ID列表'`);
    await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`url\` \`url\` text NOT NULL`);
    await queryRunner.query(`CREATE INDEX \`IDX_01928a19e23cafa03646155014\` ON \`canvas_showcase\` (\`type\`, \`status\`)`);
    await queryRunner.query(`CREATE INDEX \`idx_canvas_snapshots_canvas\` ON \`canvas_snapshots\` (\`canvasId\`)`);
    await queryRunner.query(`CREATE INDEX \`IDX_673df256093e454c961c50be9d\` ON \`canvas_tags\` (\`group\`, \`status\`)`);
    await queryRunner.query(`CREATE INDEX \`IDX_fd6ea9b70ca17180d3fe8e2d12\` ON \`canvas_assets\` (\`category\`)`);
    await queryRunner.query(`CREATE INDEX \`IDX_b5d9f0882c791e992071d1967c\` ON \`canvas_assets\` (\`nodeType\`)`);
    await queryRunner.query(
      `ALTER TABLE \`canvas\` ADD CONSTRAINT \`FK_4bad1aafe396ec2ab28098ba875\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`team\` ADD CONSTRAINT \`FK_49a22109d0b97611c07768e37f1\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`team\` DROP FOREIGN KEY \`FK_49a22109d0b97611c07768e37f1\``);
    await queryRunner.query(`ALTER TABLE \`canvas\` DROP FOREIGN KEY \`FK_4bad1aafe396ec2ab28098ba875\``);
    await queryRunner.query(`DROP INDEX \`IDX_b5d9f0882c791e992071d1967c\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_fd6ea9b70ca17180d3fe8e2d12\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_673df256093e454c961c50be9d\` ON \`canvas_tags\``);
    await queryRunner.query(`DROP INDEX \`idx_canvas_snapshots_canvas\` ON \`canvas_snapshots\``);
    await queryRunner.query(`DROP INDEX \`IDX_01928a19e23cafa03646155014\` ON \`canvas_showcase\``);
    await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`url\` \`url\` text NULL`);
    await queryRunner.query(`ALTER TABLE \`script_storyline\` DROP COLUMN \`synopsisIds\``);
  }
}
