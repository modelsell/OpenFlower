import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSourceJsonToCanvasAssets1767930000000 implements MigrationInterface {
  name = 'AddSourceJsonToCanvasAssets1767930000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('canvas_assets', 'sourceJson');
    if (!hasColumn) {
      await queryRunner.addColumn(
        'canvas_assets',
        new TableColumn({
          name: 'sourceJson',
          type: 'text',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('canvas_assets', 'sourceJson');
    if (hasColumn) {
      await queryRunner.dropColumn('canvas_assets', 'sourceJson');
    }
  }
}
