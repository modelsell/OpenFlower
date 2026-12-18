import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateMissionResources1758000004000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'mission_resources',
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
            name: 'fileName',
            type: 'varchar',
            length: '255',
            isNullable: false,
            comment: '文件名称',
          },
          {
            name: 'fileUrl',
            type: 'varchar',
            length: '500',
            isNullable: false,
            comment: '文件URL',
          },
          {
            name: 'fileType',
            type: 'varchar',
            length: '50',
            isNullable: false,
            comment: '文件类型 (image/video/audio/document/other)',
          },
          {
            name: 'fileSize',
            type: 'bigint',
            default: 0,
            comment: '文件大小(字节)',
          },
          {
            name: 'thumbnailUrl',
            type: 'varchar',
            length: '500',
            isNullable: true,
            comment: '缩略图URL',
          },
          {
            name: 'description',
            type: 'varchar',
            length: '500',
            isNullable: true,
            comment: '文件描述',
          },
          {
            name: 'sortOrder',
            type: 'int',
            default: 100,
            comment: '排序权重，越大越靠前',
          },
          {
            name: 'status',
            type: 'tinyint',
            default: 1,
            comment: '状态 0=禁用 1=启用',
          },
        ],
        indices: [
          {
            name: 'idx_mission_resources_mission_id',
            columnNames: ['missionId'],
          },
          {
            name: 'idx_mission_resources_file_type',
            columnNames: ['fileType'],
          },
          {
            name: 'idx_mission_resources_status',
            columnNames: ['status'],
          },
          {
            name: 'idx_mission_resources_sort_order',
            columnNames: ['sortOrder'],
          },
          {
            name: 'idx_mission_resources_mission_status',
            columnNames: ['missionId', 'status'],
          },
        ],
        foreignKeys: [
          {
            columnNames: ['missionId'],
            referencedTableName: 'missions',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('mission_resources');
  }
}
