import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSocialTasksAndExtendBalanceLog1771000000000 implements MigrationInterface {
  name = 'CreateSocialTasksAndExtendBalanceLog1771000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 创建 social_tasks 表
    const socialTasksTableExists = await queryRunner.hasTable('social_tasks');
    if (!socialTasksTableExists) {
      await queryRunner.query(
        `CREATE TABLE \`social_tasks\` (
          \`id\` int NOT NULL AUTO_INCREMENT,
          \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6),
          \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
          \`deletedAt\` datetime(6) NULL COMMENT '删除时间',
          \`userId\` int NOT NULL COMMENT '用户ID',
          \`taskId\` varchar(64) NOT NULL COMMENT '任务唯一标识',
          \`stage\` enum('COPIED_CONTENT', 'SUBMITTED_LINK', 'COMPLETED') NOT NULL COMMENT '任务阶段' DEFAULT 'COPIED_CONTENT',
          \`postLink\` varchar(512) NULL COMMENT '用户提交的链接',
          \`submittedAt\` datetime NULL COMMENT '提交时间',
          \`verifyStatus\` enum('PENDING', 'APPROVED', 'REJECTED') NOT NULL COMMENT '审核状态' DEFAULT 'PENDING',
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`unique_task_id\` (\`taskId\`),
          UNIQUE KEY \`unique_post_link\` (\`postLink\`),
          KEY \`idx_user_id\` (\`userId\`),
          KEY \`idx_verify_status\` (\`verifyStatus\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='社交任务表'`,
      );
    }

    // 检查 balance_log 表是否存在 meta_data 字段
    const balanceLogTableExists = await queryRunner.hasTable('balance_log');
    if (balanceLogTableExists) {
      const columns = await queryRunner.query(`SHOW COLUMNS FROM \`balance_log\` LIKE 'meta_data'`);
      if (columns.length === 0) {
        await queryRunner.query(
          `ALTER TABLE \`balance_log\` ADD COLUMN \`meta_data\` json NULL COMMENT '元数据(JSON格式，存储任务详情等)' AFTER \`remark\``,
        );
      }

      // 检查是否有 status 字段
      const statusColumns = await queryRunner.query(`SHOW COLUMNS FROM \`balance_log\` LIKE 'status'`);
      if (statusColumns.length === 0) {
        await queryRunner.query(
          `ALTER TABLE \`balance_log\` ADD COLUMN \`status\` enum('PENDING', 'VERIFIED', 'REJECTED') NULL COMMENT '状态(用于社交任务等)' AFTER \`meta_data\``,
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除 social_tasks 表
    const socialTasksTableExists = await queryRunner.hasTable('social_tasks');
    if (socialTasksTableExists) {
      await queryRunner.query(`DROP TABLE \`social_tasks\``);
    }

    // 删除 balance_log 表的扩展字段
    const balanceLogTableExists = await queryRunner.hasTable('balance_log');
    if (balanceLogTableExists) {
      const columns = await queryRunner.query(`SHOW COLUMNS FROM \`balance_log\` LIKE 'meta_data'`);
      if (columns.length > 0) {
        await queryRunner.query(`ALTER TABLE \`balance_log\` DROP COLUMN \`meta_data\``);
      }

      const statusColumns = await queryRunner.query(`SHOW COLUMNS FROM \`balance_log\` LIKE 'status'`);
      if (statusColumns.length > 0) {
        await queryRunner.query(`ALTER TABLE \`balance_log\` DROP COLUMN \`status\``);
      }
    }
  }
}
