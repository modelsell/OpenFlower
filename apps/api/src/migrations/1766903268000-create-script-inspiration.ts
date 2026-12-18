import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateScriptInspiration1766903268000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'script_inspiration',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'scriptId',
            type: 'int',
            comment: '剧本ID',
          },
          {
            name: 'content',
            type: 'text',
            comment: '灵感内容',
          },
          {
            name: 'order',
            type: 'int',
            default: 0,
            comment: '排序',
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
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'script_inspiration',
      new TableForeignKey({
        columnNames: ['scriptId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'script',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('script_inspiration');
    if (table) {
      const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.indexOf('scriptId') !== -1);
      if (foreignKey) {
        await queryRunner.dropForeignKey('script_inspiration', foreignKey);
      }
    }
    await queryRunner.dropTable('script_inspiration');
  }
}
