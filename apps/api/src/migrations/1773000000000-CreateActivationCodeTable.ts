import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateActivationCodeTable1773000000000 implements MigrationInterface {
  name = 'CreateActivationCodeTable1773000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 先清理掉之前失败迁移可能留下的半成品
    await queryRunner.query(`DROP TABLE IF EXISTS \`activation_code\``);

    try {
      await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`activatedByCode\``);
    } catch (e) {
      // 如果列不存在则忽略报错
    }

    // 1. 创建激活码表
    await queryRunner.query(`
            CREATE TABLE \`activation_code\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) COMMENT '创建时间',
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6) COMMENT '更新时间',
                \`deletedAt\` datetime(6) NULL COMMENT '删除时间',
                \`code\` varchar(32) NOT NULL COMMENT '激活码',
                \`totalCount\` int NOT NULL DEFAULT '1' COMMENT '可使用总次数',
                \`usedCount\` int NOT NULL DEFAULT '0' COMMENT '已使用次数',
                \`status\` int NOT NULL DEFAULT '1' COMMENT '状态 1:有效 0:无效',
                \`batchName\` varchar(128) NULL COMMENT '批次名称/备注',
                \`expirationTime\` datetime NULL COMMENT '过期时间',
                UNIQUE INDEX \`IDX_ACTIVATION_CODE_CODE\` (\`code\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE=InnoDB
        `);

    // 2. 在用户表增加关联字段
    await queryRunner.query(`
            ALTER TABLE \`users\` ADD \`activatedByCode\` varchar(32) NULL COMMENT '使用的激活码'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`activatedByCode\``);
    await queryRunner.query(`DROP TABLE \`activation_code\``);
  }
}
