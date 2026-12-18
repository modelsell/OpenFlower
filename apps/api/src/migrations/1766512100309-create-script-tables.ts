import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateScriptTables1766512100309 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'script',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
            comment: '剧本标题',
          },
          {
            name: 'coverUrl',
            type: 'text',
            isNullable: true,
            comment: '封面图片URL',
          },
          {
            name: 'userId',
            type: 'int',
            comment: '用户ID',
          },
          {
            name: 'createdAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            comment: '创建时间',
          },
          {
            name: 'updatedAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
            comment: '更新时间',
          },
          {
            name: 'deletedAt',
            type: 'datetime',
            isNullable: true,
            comment: '删除时间',
          },
        ],
      }),
      true,
    );

    await queryRunner.createTable(
      new Table({
        name: 'script_chapter',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
            comment: '章节标题',
          },
          {
            name: 'content',
            type: 'mediumtext',
            comment: '章节内容',
          },
          {
            name: 'order',
            type: 'int',
            default: 0,
            comment: '排序',
          },
          {
            name: 'scriptId',
            type: 'int',
            comment: '剧本ID',
          },
          {
            name: 'createdAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            comment: '创建时间',
          },
          {
            name: 'updatedAt',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
            comment: '更新时间',
          },
          {
            name: 'deletedAt',
            type: 'datetime',
            isNullable: true,
            comment: '删除时间',
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'script_chapter',
      new TableForeignKey({
        columnNames: ['scriptId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'script',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('script_chapter');
    const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.indexOf('scriptId') !== -1);
    await queryRunner.dropForeignKey('script_chapter', foreignKey);
    await queryRunner.dropTable('script_chapter');
    await queryRunner.dropTable('script');
  }
}
