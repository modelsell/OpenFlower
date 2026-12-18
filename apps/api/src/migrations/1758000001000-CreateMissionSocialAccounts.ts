import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateMissionSocialAccounts1758000001000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'mission_social_accounts',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'createdAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'deletedAt',
            type: 'datetime',
            isNullable: true,
          },
          {
            name: 'userId',
            type: 'int',
            isNullable: false,
            comment: '所属用户ID',
          },
          {
            name: 'platform',
            type: 'varchar',
            length: '30',
            comment: '平台类型',
          },
          {
            name: 'homepageUrl',
            type: 'varchar',
            length: '200',
            comment: '主页链接',
          },
          {
            name: 'accountId',
            type: 'varchar',
            length: '100',
            comment: '账号ID',
          },
          {
            name: 'displayName',
            type: 'varchar',
            length: '100',
            isNullable: true,
            comment: '账号展示名',
          },
          {
            name: 'status',
            type: 'tinyint',
            default: 0,
            comment: '审核状态 0待审核 1通过 2拒绝',
          },
          {
            name: 'reviewNote',
            type: 'text',
            isNullable: true,
            comment: '审核备注',
          },
          {
            name: 'reviewedBy',
            type: 'int',
            isNullable: true,
            comment: '审核人ID',
          },
          {
            name: 'reviewedAt',
            type: 'datetime',
            isNullable: true,
            comment: '审核时间',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['userId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
            onUpdate: 'NO ACTION',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('mission_social_accounts');
  }
}
