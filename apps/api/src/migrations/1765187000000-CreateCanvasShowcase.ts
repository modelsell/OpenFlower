import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCanvasShowcase1765187000000 implements MigrationInterface {
  name = 'CreateCanvasShowcase1765187000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`canvas_showcase\` (
        \`id\` int(11) NOT NULL AUTO_INCREMENT COMMENT '主键ID',
        \`canvasId\` varchar(255) NOT NULL COMMENT '关联的画布ID (UUID)',
        \`type\` varchar(50) NOT NULL DEFAULT 'hero' COMMENT '展位类型: hero-顶部大图, feed-置顶推荐',
        \`sortOrder\` int(11) NOT NULL DEFAULT '0' COMMENT '排序权重，数值越小越靠前',
        \`status\` tinyint(4) NOT NULL DEFAULT '1' COMMENT '状态: 1-启用, 0-禁用',
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        KEY \`idx_type_status\` (\`type\`, \`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='画布精选展位配置表';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`canvas_showcase\``);
  }
}
