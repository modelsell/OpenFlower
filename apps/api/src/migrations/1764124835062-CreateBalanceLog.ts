import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBalanceLog1764124835062 implements MigrationInterface {
  name = 'CreateBalanceLog1764124835062';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查表是否存在，如果不存在才创建
    const tableExists = await queryRunner.hasTable('balance_log');
    if (!tableExists) {
      await queryRunner.query(
        `CREATE TABLE \`balance_log\` (\`id\` int NOT NULL AUTO_INCREMENT, \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL COMMENT '删除时间', \`userId\` int NOT NULL COMMENT '用户ID', \`type\` varchar(50) NOT NULL COMMENT '变动类型: chat, mj, recharge, etc.', \`amount\` int NOT NULL COMMENT '变动数量 (正数为加，负数为减)', \`balanceType\` varchar(50) NULL COMMENT '涉及的余额类型: model3, model4, drawMj, etc.', \`remark\` text NULL COMMENT '备注', PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
      );
    }

    // 处理可能存在的 NULL 值，避免 ALTER TABLE 时报错
    try {
      await queryRunner.query(`UPDATE \`agent_runs\` SET \`isExample\` = 0 WHERE \`isExample\` IS NULL`);
    } catch (e) {}
    try {
      await queryRunner.query(`UPDATE \`agent_runs\` SET \`fileUploadStatus\` = 0 WHERE \`fileUploadStatus\` IS NULL`);
    } catch (e) {}

    await queryRunner.query(
      `ALTER TABLE \`agent_runs\` CHANGE \`isExample\` \`isExample\` int NOT NULL COMMENT '是否为示例运行记录: 0:否 1:是' DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`agent_runs\` CHANGE \`fileUploadStatus\` \`fileUploadStatus\` int NOT NULL COMMENT '文件上传状态: 0:无文件 1:上传中 2:上传完成 3:上传失败' DEFAULT '0'`,
    );
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`outputParametersConfig\` \`outputParametersConfig\` json NULL COMMENT '输出参数配置'`);
    await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`source\``);
    await queryRunner.query(
      `ALTER TABLE \`agents\` ADD \`source\` varchar(10) NOT NULL COMMENT '智能体来源: admin:管理员创建 user:用户发布' DEFAULT 'admin'`,
    );
    await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`isPublic\``);
    await queryRunner.query(`ALTER TABLE \`agents\` ADD \`isPublic\` int NOT NULL COMMENT '是否公开展示: 0:不公开 1:公开' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`reviewStatus\``);
    await queryRunner.query(
      `ALTER TABLE \`agents\` ADD \`reviewStatus\` int NOT NULL COMMENT '审核状态: 0:待审核 1:审核通过 2:审核拒绝' DEFAULT '0'`,
    );
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`reviewNote\` \`reviewNote\` text NULL COMMENT '审核备注'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`reviewerId\` \`reviewerId\` int NULL COMMENT '审核者ID'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`reviewedAt\` \`reviewedAt\` datetime NULL COMMENT '审核时间'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`usageCount\` \`usageCount\` int NOT NULL COMMENT '使用次数统计' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`likeCount\` \`likeCount\` int NOT NULL COMMENT '点赞数' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` CHANGE \`id\` \`id\` int NOT NULL AUTO_INCREMENT`);
    await queryRunner.query(
      `ALTER TABLE \`agent_credentials\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`agent_credentials\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` DROP COLUMN \`status\``);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` ADD \`status\` int NOT NULL COMMENT '凭证状态: 0:禁用 1:启用' DEFAULT '1'`);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` DROP COLUMN \`isValid\``);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` ADD \`isValid\` int NOT NULL COMMENT '凭证是否有效: 0:无效 1:有效' DEFAULT '1'`);
    await queryRunner.query(
      `ALTER TABLE \`agent_topics\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`agent_topics\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`agent_topics\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(`ALTER TABLE \`agent_topics\` CHANGE \`topicId\` \`topicId\` varchar(18) NOT NULL COMMENT '专题ID'`);
    // 检查索引是否存在，避免重复添加
    const agentTopicsTable = await queryRunner.getTable('agent_topics');
    const indexExists = agentTopicsTable.indices.some((index) => index.name === 'IDX_462bc833951fb37287c6e11094');
    if (!indexExists) {
      await queryRunner.query(`ALTER TABLE \`agent_topics\` ADD UNIQUE INDEX \`IDX_462bc833951fb37287c6e11094\` (\`topicId\`)`);
    }
    await queryRunner.query(`ALTER TABLE \`canvas\` CHANGE \`shareActive\` \`shareActive\` tinyint NULL DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`canvas\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)`);
    await queryRunner.query(
      `ALTER TABLE \`canvas\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`canvas\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
    await queryRunner.query(`ALTER TABLE \`mission_resources\` CHANGE \`id\` \`id\` int NOT NULL AUTO_INCREMENT`);
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_resources\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`fileType\` \`fileType\` varchar(50) NOT NULL COMMENT '文件类型 (image/video/document/other)'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`fileSize\` \`fileSize\` bigint NOT NULL COMMENT '文件大小(字节)' DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`sortOrder\` \`sortOrder\` int NOT NULL COMMENT '排序权重，越大越靠前' DEFAULT '100'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`status\` \`status\` tinyint NOT NULL COMMENT '状态 0=禁用 1=启用' DEFAULT '1'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`missions\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`missions\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`progress\` \`progress\` int NOT NULL COMMENT '任务进度 (0-100)' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`amount\` \`amount\` decimal(10,2) NOT NULL COMMENT '任务奖励金额' DEFAULT '0.00'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`activityTime\` \`activityTime\` varchar(150) NULL COMMENT '活动时间描述'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`settlementMethod\` \`settlementMethod\` text NULL COMMENT '结算方式说明'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`sortOrder\` \`sortOrder\` int NOT NULL COMMENT '排序权重，越大越靠前' DEFAULT '100'`);
    await queryRunner.query(`ALTER TABLE \`project\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)`);
    await queryRunner.query(
      `ALTER TABLE \`project\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`project\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`canvas_assets\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`canvas_assets\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`platform\` \`platform\` varchar(30) NOT NULL COMMENT '账号平台类型'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`homepageUrl\` \`homepageUrl\` varchar(200) NOT NULL COMMENT '账号主页地址'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`accountId\` \`accountId\` varchar(100) NOT NULL COMMENT '账号唯一ID'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`displayName\` \`displayName\` varchar(100) NULL COMMENT '账号展示名称'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` DROP COLUMN \`status\``);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` ADD \`status\` int NOT NULL COMMENT '审核状态 0待审核 1已通过 2已拒绝' DEFAULT '0'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`reviewedBy\` \`reviewedBy\` int NULL COMMENT '审核管理员ID'`);
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` CHANGE \`id\` \`id\` int NOT NULL AUTO_INCREMENT`);
    await queryRunner.query(
      `ALTER TABLE \`mission_work_uploads\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_work_uploads\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_applications\` CHANGE \`createdAt\` \`createdAt\` datetime(6) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_applications\` CHANGE \`updatedAt\` \`updatedAt\` datetime(6) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`deletedAt\` \`deletedAt\` datetime(6) NULL COMMENT '删除时间'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`socialAccountId\` \`socialAccountId\` int NOT NULL COMMENT '绑定账号ID'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` DROP COLUMN \`status\``);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` ADD \`status\` int NOT NULL COMMENT '申请状态 0待审核 1通过 2拒绝' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`remark\` \`remark\` text NULL COMMENT '申请备注'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`reviewNote\` \`reviewNote\` text NULL COMMENT '审核备注'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`reviewedBy\` \`reviewedBy\` int NULL COMMENT '审核人ID'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`reviewedAt\` \`reviewedAt\` datetime NULL COMMENT '审核时间'`);
    // 检查并添加 agent_credentials 索引
    const agentCredentialsTable = await queryRunner.getTable('agent_credentials');
    if (!agentCredentialsTable.indices.some((index) => index.name === 'IDX_d24092e893407a71060745800e')) {
      await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_d24092e893407a71060745800e\` ON \`agent_credentials\` (\`userId\`, \`platform\`)`);
    }

    // 检查并添加 canvas 索引
    const canvasTable = await queryRunner.getTable('canvas');
    if (!canvasTable.indices.some((index) => index.name === 'IDX_edc9c0e561775df01092997557')) {
      await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_edc9c0e561775df01092997557\` ON \`canvas\` (\`userId\`, \`projectId\`, \`canvasId\`)`);
    }

    // 检查并添加 canvas_share_member 索引
    const canvasShareMemberTable = await queryRunner.getTable('canvas_share_member');
    if (!canvasShareMemberTable.indices.some((index) => index.name === 'IDX_02bc7281050d62e153aff2d89f')) {
      await queryRunner.query(`CREATE INDEX \`IDX_02bc7281050d62e153aff2d89f\` ON \`canvas_share_member\` (\`canvasId\`)`);
    }
    if (!canvasShareMemberTable.indices.some((index) => index.name === 'IDX_b055a7780dcbce9b3b8de7ca3a')) {
      await queryRunner.query(`CREATE INDEX \`IDX_b055a7780dcbce9b3b8de7ca3a\` ON \`canvas_share_member\` (\`userId\`)`);
    }

    // 检查并添加 team 索引
    const teamTable = await queryRunner.getTable('team');
    if (!teamTable.indices.some((index) => index.name === 'IDX_49a22109d0b97611c07768e37f')) {
      await queryRunner.query(`CREATE INDEX \`IDX_49a22109d0b97611c07768e37f\` ON \`team\` (\`ownerId\`)`);
    }

    // 检查并添加 team_member 索引
    const teamMemberTable = await queryRunner.getTable('team_member');
    if (!teamMemberTable.indices.some((index) => index.name === 'IDX_74da8f612921485e1005dc8e22')) {
      await queryRunner.query(`CREATE INDEX \`IDX_74da8f612921485e1005dc8e22\` ON \`team_member\` (\`teamId\`)`);
    }
    if (!teamMemberTable.indices.some((index) => index.name === 'IDX_d2be3e8fc9ab0f69673721c7fc')) {
      await queryRunner.query(`CREATE INDEX \`IDX_d2be3e8fc9ab0f69673721c7fc\` ON \`team_member\` (\`userId\`)`);
    }

    // 检查并添加 canvas_assets 索引
    const canvasAssetsTable = await queryRunner.getTable('canvas_assets');
    if (!canvasAssetsTable.indices.some((index) => index.name === 'IDX_53bd297cb1216f64d76bb27b70')) {
      await queryRunner.query(`CREATE INDEX \`IDX_53bd297cb1216f64d76bb27b70\` ON \`canvas_assets\` (\`type\`)`);
    }
    if (!canvasAssetsTable.indices.some((index) => index.name === 'IDX_7af62dc89317ea0f012b1781f3')) {
      await queryRunner.query(`CREATE INDEX \`IDX_7af62dc89317ea0f012b1781f3\` ON \`canvas_assets\` (\`ownerId\`)`);
    }
    if (!canvasAssetsTable.indices.some((index) => index.name === 'IDX_e6a79f0156b4753d792e1090d6')) {
      await queryRunner.query(`CREATE INDEX \`IDX_e6a79f0156b4753d792e1090d6\` ON \`canvas_assets\` (\`teamId\`)`);
    }
    if (!canvasAssetsTable.indices.some((index) => index.name === 'IDX_f403309ce684d5eaa056e8a70b')) {
      await queryRunner.query(`CREATE INDEX \`IDX_f403309ce684d5eaa056e8a70b\` ON \`canvas_assets\` (\`isPublic\`)`);
    }
    if (!canvasAssetsTable.indices.some((index) => index.name === 'IDX_93279127a614d60c40e6705e24')) {
      await queryRunner.query(`CREATE INDEX \`IDX_93279127a614d60c40e6705e24\` ON \`canvas_assets\` (\`lastUsedAt\`)`);
    }
    // 检查并添加 agent_credentials 外键
    if (!agentCredentialsTable.foreignKeys.some((fk) => fk.columnNames.includes('userId') && fk.referencedTableName === 'users')) {
      await queryRunner.query(
        `ALTER TABLE \`agent_credentials\` ADD CONSTRAINT \`FK_e25be58e76bdfd6837936ccc57b\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }

    // 检查并添加 mission_resources 外键
    const missionResourcesTable = await queryRunner.getTable('mission_resources');
    if (!missionResourcesTable.foreignKeys.some((fk) => fk.columnNames.includes('missionId') && fk.referencedTableName === 'missions')) {
      await queryRunner.query(
        `ALTER TABLE \`mission_resources\` ADD CONSTRAINT \`FK_b73061dcb601cb59db1e973c2f1\` FOREIGN KEY (\`missionId\`) REFERENCES \`missions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }

    // 检查并添加 mission_social_accounts 外键
    const missionSocialAccountsTable = await queryRunner.getTable('mission_social_accounts');
    if (!missionSocialAccountsTable.foreignKeys.some((fk) => fk.columnNames.includes('userId') && fk.referencedTableName === 'users')) {
      await queryRunner.query(
        `ALTER TABLE \`mission_social_accounts\` ADD CONSTRAINT \`FK_13f4044ca43a0198b62cce27502\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }

    // 检查并添加 mission_work_uploads 外键
    const missionWorkUploadsTable = await queryRunner.getTable('mission_work_uploads');
    if (!missionWorkUploadsTable.foreignKeys.some((fk) => fk.columnNames.includes('missionId') && fk.referencedTableName === 'missions')) {
      await queryRunner.query(
        `ALTER TABLE \`mission_work_uploads\` ADD CONSTRAINT \`FK_2123f71a0a79efa34b9d5b98777\` FOREIGN KEY (\`missionId\`) REFERENCES \`missions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }
    if (
      !missionWorkUploadsTable.foreignKeys.some((fk) => fk.columnNames.includes('applicationId') && fk.referencedTableName === 'mission_applications')
    ) {
      await queryRunner.query(
        `ALTER TABLE \`mission_work_uploads\` ADD CONSTRAINT \`FK_feeba5912061d0c79979723e9c1\` FOREIGN KEY (\`applicationId\`) REFERENCES \`mission_applications\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }
    if (!missionWorkUploadsTable.foreignKeys.some((fk) => fk.columnNames.includes('userId') && fk.referencedTableName === 'users')) {
      await queryRunner.query(
        `ALTER TABLE \`mission_work_uploads\` ADD CONSTRAINT \`FK_ffcdd8eb6c49f076df483850cc1\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }

    // 检查并添加 mission_applications 外键
    const missionApplicationsTable = await queryRunner.getTable('mission_applications');
    if (!missionApplicationsTable.foreignKeys.some((fk) => fk.columnNames.includes('missionId') && fk.referencedTableName === 'missions')) {
      await queryRunner.query(
        `ALTER TABLE \`mission_applications\` ADD CONSTRAINT \`FK_aaafc0ffb1bc514baf75407856d\` FOREIGN KEY (\`missionId\`) REFERENCES \`missions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }
    if (!missionApplicationsTable.foreignKeys.some((fk) => fk.columnNames.includes('userId') && fk.referencedTableName === 'users')) {
      await queryRunner.query(
        `ALTER TABLE \`mission_applications\` ADD CONSTRAINT \`FK_7189854a303da9443aeb9554cb0\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }
    if (
      !missionApplicationsTable.foreignKeys.some(
        (fk) => fk.columnNames.includes('socialAccountId') && fk.referencedTableName === 'mission_social_accounts',
      )
    ) {
      await queryRunner.query(
        `ALTER TABLE \`mission_applications\` ADD CONSTRAINT \`FK_3b596fcaf3c1d679b375b5d844d\` FOREIGN KEY (\`socialAccountId\`) REFERENCES \`mission_social_accounts\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`mission_applications\` DROP FOREIGN KEY \`FK_3b596fcaf3c1d679b375b5d844d\``);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` DROP FOREIGN KEY \`FK_7189854a303da9443aeb9554cb0\``);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` DROP FOREIGN KEY \`FK_aaafc0ffb1bc514baf75407856d\``);
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` DROP FOREIGN KEY \`FK_ffcdd8eb6c49f076df483850cc1\``);
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` DROP FOREIGN KEY \`FK_feeba5912061d0c79979723e9c1\``);
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` DROP FOREIGN KEY \`FK_2123f71a0a79efa34b9d5b98777\``);
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` DROP FOREIGN KEY \`FK_13f4044ca43a0198b62cce27502\``);
    await queryRunner.query(`ALTER TABLE \`mission_resources\` DROP FOREIGN KEY \`FK_b73061dcb601cb59db1e973c2f1\``);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` DROP FOREIGN KEY \`FK_e25be58e76bdfd6837936ccc57b\``);
    await queryRunner.query(`DROP INDEX \`IDX_93279127a614d60c40e6705e24\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_f403309ce684d5eaa056e8a70b\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_e6a79f0156b4753d792e1090d6\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_7af62dc89317ea0f012b1781f3\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_53bd297cb1216f64d76bb27b70\` ON \`canvas_assets\``);
    await queryRunner.query(`DROP INDEX \`IDX_d2be3e8fc9ab0f69673721c7fc\` ON \`team_member\``);
    await queryRunner.query(`DROP INDEX \`IDX_74da8f612921485e1005dc8e22\` ON \`team_member\``);
    await queryRunner.query(`DROP INDEX \`IDX_49a22109d0b97611c07768e37f\` ON \`team\``);
    await queryRunner.query(`DROP INDEX \`IDX_b055a7780dcbce9b3b8de7ca3a\` ON \`canvas_share_member\``);
    await queryRunner.query(`DROP INDEX \`IDX_02bc7281050d62e153aff2d89f\` ON \`canvas_share_member\``);
    await queryRunner.query(`DROP INDEX \`IDX_edc9c0e561775df01092997557\` ON \`canvas\``);
    await queryRunner.query(`DROP INDEX \`IDX_d24092e893407a71060745800e\` ON \`agent_credentials\``);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`reviewedAt\` \`reviewedAt\` datetime NULL`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`reviewedBy\` \`reviewedBy\` int NULL`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`reviewNote\` \`reviewNote\` text NULL`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`remark\` \`remark\` text NULL`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` DROP COLUMN \`status\``);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` ADD \`status\` tinyint NOT NULL COMMENT '状态 0待审核 1通过 2拒绝' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`socialAccountId\` \`socialAccountId\` int NOT NULL COMMENT '账号ID'`);
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`mission_applications\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_applications\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_work_uploads\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_work_uploads\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_work_uploads\` CHANGE \`id\` \`id\` int NOT NULL AUTO_INCREMENT COMMENT '主键'`);
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`reviewedBy\` \`reviewedBy\` int NULL COMMENT '审核人ID'`);
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` DROP COLUMN \`status\``);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` ADD \`status\` tinyint NOT NULL COMMENT '审核状态 0待审核 1通过 2拒绝' DEFAULT '0'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`displayName\` \`displayName\` varchar(100) NULL COMMENT '账号展示名'`);
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`accountId\` \`accountId\` varchar(100) NOT NULL COMMENT '账号ID'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`homepageUrl\` \`homepageUrl\` varchar(200) NOT NULL COMMENT '主页链接'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`platform\` \`platform\` varchar(30) NOT NULL COMMENT '平台类型'`);
    await queryRunner.query(`ALTER TABLE \`mission_social_accounts\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_social_accounts\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`canvas_assets\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`canvas_assets\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE \`project\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`project\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`project\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`sortOrder\` \`sortOrder\` int NOT NULL COMMENT '排序权重' DEFAULT '100'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`settlementMethod\` \`settlementMethod\` text NULL COMMENT '结算方式'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`activityTime\` \`activityTime\` varchar(150) NULL COMMENT '活动时间'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`amount\` \`amount\` decimal(10,2) NOT NULL COMMENT '任务金额' DEFAULT '0.00'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`progress\` \`progress\` int NOT NULL COMMENT '任务进度(0-100)' DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`missions\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`missions\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP`);
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`status\` \`status\` tinyint(1) NULL COMMENT '状态 0=禁用 1=启用' DEFAULT '1'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`sortOrder\` \`sortOrder\` int NULL COMMENT '排序权重，越大越靠前' DEFAULT '100'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_resources\` CHANGE \`fileSize\` \`fileSize\` bigint NULL COMMENT '文件大小(字节)' DEFAULT '0'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`fileType\` \`fileType\` varchar(50) NOT NULL COMMENT '文件类型 (image/video/audio/document/other)'`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_resources\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE \`mission_resources\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`mission_resources\` CHANGE \`id\` \`id\` int NOT NULL AUTO_INCREMENT COMMENT '主键ID'`);
    await queryRunner.query(`ALTER TABLE \`canvas\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL`);
    await queryRunner.query(
      `ALTER TABLE \`canvas\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`canvas\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL DEFAULT CURRENT_TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE \`canvas\` CHANGE \`shareActive\` \`shareActive\` tinyint(1) NULL`);
    await queryRunner.query(`ALTER TABLE \`agent_topics\` DROP INDEX \`IDX_462bc833951fb37287c6e11094\``);
    await queryRunner.query(
      `ALTER TABLE \`agent_topics\` CHANGE \`topicId\` \`topicId\` varchar(18) COLLATE "utf8mb4_unicode_ci" NOT NULL COMMENT '专题ID'`,
    );
    await queryRunner.query(`ALTER TABLE \`agent_topics\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`agent_topics\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE \`agent_topics\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` DROP COLUMN \`isValid\``);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` ADD \`isValid\` tinyint(1) NULL COMMENT '凭证是否有效: 0:无效 1:有效' DEFAULT '1'`);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` DROP COLUMN \`status\``);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` ADD \`status\` tinyint(1) NULL COMMENT '凭证状态: 0:禁用 1:启用' DEFAULT '1'`);
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` CHANGE \`deletedAt\` \`deletedAt\` datetime(0) NULL COMMENT '删除时间'`);
    await queryRunner.query(
      `ALTER TABLE \`agent_credentials\` CHANGE \`updatedAt\` \`updatedAt\` datetime(0) NOT NULL COMMENT '更新时间' DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE \`agent_credentials\` CHANGE \`createdAt\` \`createdAt\` datetime(0) NOT NULL COMMENT '创建时间' DEFAULT CURRENT_TIMESTAMP`,
    );
    await queryRunner.query(`ALTER TABLE \`agent_credentials\` CHANGE \`id\` \`id\` int NOT NULL AUTO_INCREMENT COMMENT '主键ID'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`likeCount\` \`likeCount\` int NULL DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`usageCount\` \`usageCount\` int NULL DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`reviewedAt\` \`reviewedAt\` datetime NULL`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`reviewerId\` \`reviewerId\` int NULL`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`reviewNote\` \`reviewNote\` text NULL`);
    await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`reviewStatus\``);
    await queryRunner.query(`ALTER TABLE \`agents\` ADD \`reviewStatus\` tinyint(1) NULL DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`isPublic\``);
    await queryRunner.query(`ALTER TABLE \`agents\` ADD \`isPublic\` tinyint(1) NULL DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE \`agents\` DROP COLUMN \`source\``);
    await queryRunner.query(`ALTER TABLE \`agents\` ADD \`source\` varchar(20) NULL DEFAULT 'admin'`);
    await queryRunner.query(`ALTER TABLE \`agents\` CHANGE \`outputParametersConfig\` \`outputParametersConfig\` json NULL`);
    await queryRunner.query(
      `ALTER TABLE \`agent_runs\` CHANGE \`fileUploadStatus\` \`fileUploadStatus\` int NULL COMMENT '文件上传状态: 0-无文件, 1-上传中, 2-上传完成, 3-上传失败'`,
    );
    await queryRunner.query(`ALTER TABLE \`agent_runs\` CHANGE \`isExample\` \`isExample\` int NULL`);
    await queryRunner.query(`DROP TABLE \`balance_log\``);
  }
}
