import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateMissionWorkUploads1758000003000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'mission_work_uploads',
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
            name: 'applicationId',
            type: 'int',
            isNullable: false,
            comment: '报名记录ID',
          },
          {
            name: 'userId',
            type: 'int',
            isNullable: false,
            comment: '用户ID',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '120',
            isNullable: true,
            comment: '作品标题',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
            comment: '作品描述',
          },
          {
            name: 'fileType',
            type: 'varchar',
            length: '20',
            default: "'image'",
            comment: '文件类型',
          },
          {
            name: 'fileUrl',
            type: 'varchar',
            length: '500',
            isNullable: false,
            comment: '文件地址',
          },
          {
            name: 'thumbUrl',
            type: 'varchar',
            length: '500',
            isNullable: true,
            comment: '缩略图地址',
          },
          {
            name: 'metadata',
            type: 'json',
            isNullable: true,
            comment: '附加信息',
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
            columnNames: ['missionId'],
            referencedTableName: 'missions',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['applicationId'],
            referencedTableName: 'mission_applications',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['userId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('mission_work_uploads');
  }
}
