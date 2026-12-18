import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateCanvasSnapshotsTable1764091035000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'canvas_snapshots',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'createdAt', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
          { name: 'canvasId', type: 'varchar', length: '128' },
          { name: 'version', type: 'int', default: 0 },
          { name: 'state', type: 'longblob' },
          { name: 'stateVector', type: 'longblob', isNullable: true },
          { name: 'streamCursor', type: 'varchar', length: '128', isNullable: true },
        ],
      }),
      true,
    );
    await queryRunner.createIndex('canvas_snapshots', new TableIndex({ name: 'IDX_canvas_snapshots_canvas', columnNames: ['canvasId'] }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('canvas_snapshots', 'IDX_canvas_snapshots_canvas');
    await queryRunner.dropTable('canvas_snapshots');
  }
}
