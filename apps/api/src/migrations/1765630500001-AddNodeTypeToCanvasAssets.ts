import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class AddNodeTypeToCanvasAssets1765630500001 implements MigrationInterface {
  name = 'AddNodeTypeToCanvasAssets1765630500001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'canvas_assets',
      new TableColumn({
        name: 'nodeType',
        type: 'varchar',
        length: '16',
        isNullable: true,
      }),
    );
    await queryRunner.createIndex('canvas_assets', new TableIndex({ name: 'IDX_canvas_assets_nodeType', columnNames: ['nodeType'] }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('canvas_assets', 'IDX_canvas_assets_nodeType');
    await queryRunner.dropColumn('canvas_assets', 'nodeType');
  }
}
