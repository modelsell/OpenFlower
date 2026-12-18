import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddDeletedAtToScriptInspiration1766904097000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'script_inspiration',
      new TableColumn({
        name: 'deletedAt',
        type: 'datetime',
        isNullable: true,
        comment: '删除时间',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('script_inspiration', 'deletedAt');
  }
}
