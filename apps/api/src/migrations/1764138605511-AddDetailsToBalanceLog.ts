import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDetailsToBalanceLog1764138605511 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查列是否存在，避免重复添加
    const table = await queryRunner.getTable('balance_log');
    const operatorIdColumn = table.findColumnByName('operatorId');

    if (!operatorIdColumn) {
      await queryRunner.query(`ALTER TABLE \`balance_log\` ADD \`operatorId\` int NULL COMMENT '实际操作人ID'`);
    }

    // 添加通用关联字段替代 details JSON 和具体业务字段
    const columns = [
      { name: 'relatedId', type: 'varchar(64)', comment: '关联ID(画布ID/应用ID等)' },
      { name: 'relatedName', type: 'varchar(255)', comment: '关联名称快照(画布名/应用名等)' },
      { name: 'model', type: 'varchar(100)', comment: '模型名称' },
    ];

    for (const col of columns) {
      if (!table.findColumnByName(col.name)) {
        await queryRunner.query(`ALTER TABLE \`balance_log\` ADD \`${col.name}\` ${col.type} NULL COMMENT '${col.comment}'`);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const columns = ['model', 'relatedName', 'relatedId', 'operatorId'];
    for (const col of columns) {
      await queryRunner.query(`ALTER TABLE \`balance_log\` DROP COLUMN \`${col}\``);
    }
  }
}
