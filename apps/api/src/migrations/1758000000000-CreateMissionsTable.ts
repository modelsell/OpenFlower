import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateMissionsTable1758000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'missions',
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
            name: 'title',
            type: 'varchar',
            length: '200',
            comment: '任务标题',
          },
          {
            name: 'type',
            type: 'varchar',
            length: '120',
            isNullable: true,
            comment: '任务类型',
          },
          {
            name: 'coverImage',
            type: 'varchar',
            length: '500',
            comment: '任务封面图',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
            comment: '任务描述',
          },
          {
            name: 'progress',
            type: 'int',
            default: 0,
            comment: '任务进度(0-100)',
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 10,
            scale: 2,
            default: 0,
            comment: '任务金额',
          },
          {
            name: 'activityTime',
            type: 'varchar',
            length: '150',
            isNullable: true,
            comment: '活动时间',
          },
          {
            name: 'resourceUrl',
            type: 'varchar',
            length: '500',
            isNullable: true,
            comment: '资源下载链接',
          },
          {
            name: 'settlementMethod',
            type: 'text',
            isNullable: true,
            comment: '结算方式',
          },
          {
            name: 'workRequirement',
            type: 'text',
            isNullable: true,
            comment: '作品要求',
          },
          {
            name: 'activityRequirement',
            type: 'text',
            isNullable: true,
            comment: '活动要求',
          },
          {
            name: 'sampleVideoUrl',
            type: 'varchar',
            length: '500',
            isNullable: true,
            comment: '示例视频链接',
          },
          {
            name: 'applyLink',
            type: 'varchar',
            length: '500',
            isNullable: true,
            comment: '报名跳转链接',
          },
          {
            name: 'status',
            type: 'tinyint',
            default: 1,
            comment: '任务状态 0=下线 1=上线',
          },
          {
            name: 'sortOrder',
            type: 'int',
            default: 100,
            comment: '排序权重',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('missions');
  }
}
