import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateScriptEpisode1766800000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'script_episode',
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
            comment: '集标题',
          },
          {
            name: 'content',
            type: 'mediumtext',
            comment: '集内容',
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
      'script_episode',
      new TableForeignKey({
        columnNames: ['scriptId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'script',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('script_episode');
    const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.indexOf('scriptId') !== -1);
    await queryRunner.dropForeignKey('script_episode', foreignKey);
    await queryRunner.dropTable('script_episode');
  }
}
