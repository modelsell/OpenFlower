import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateMissionApplications1758000002000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'mission_applications',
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
            name: 'missionId',
            type: 'int',
            isNullable: false,
            comment: '任务ID',
          },
          {
            name: 'userId',
            type: 'int',
            isNullable: false,
            comment: '用户ID',
          },
          {
            name: 'socialAccountId',
            type: 'int',
            isNullable: false,
            comment: '账号ID',
          },
          {
            name: 'status',
            type: 'tinyint',
            default: 0,
            comment: '状态 0待审核 1通过 2拒绝',
          },
          {
            name: 'remark',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'reviewNote',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'reviewedBy',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'reviewedAt',
            type: 'datetime',
            isNullable: true,
          },
        ],
        foreignKeys: [
          {
            columnNames: ['missionId'],
            referencedTableName: 'missions',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['userId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['socialAccountId'],
            referencedTableName: 'mission_social_accounts',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('mission_applications');
  }
}
