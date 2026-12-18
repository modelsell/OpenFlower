import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateCanvasAssetsTable1758000005000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'canvas_assets',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'createdAt', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
          { name: 'updatedAt', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          { name: 'deletedAt', type: 'datetime', isNullable: true },

          { name: 'type', type: 'varchar', length: '16' },
          { name: 'title', type: 'varchar', length: '255', isNullable: true },
          { name: 'url', type: 'text' },
          { name: 'coverUrl', type: 'varchar', length: '255', isNullable: true },
          { name: 'ownerId', type: 'int' },
          { name: 'isPublic', type: 'tinyint', default: 0 },
          { name: 'tagsJson', type: 'text', isNullable: true },
          { name: 'usageCount', type: 'int', default: 0 },
          { name: 'lastUsedAt', type: 'datetime', isNullable: true },
          { name: 'sourceNodeId', type: 'varchar', length: '64', isNullable: true },
          { name: 'projectId', type: 'int', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.createIndex('canvas_assets', new TableIndex({ name: 'IDX_canvas_assets_type', columnNames: ['type'] }));
    await queryRunner.createIndex('canvas_assets', new TableIndex({ name: 'IDX_canvas_assets_ownerId', columnNames: ['ownerId'] }));
    await queryRunner.createIndex('canvas_assets', new TableIndex({ name: 'IDX_canvas_assets_isPublic', columnNames: ['isPublic'] }));
    await queryRunner.createIndex('canvas_assets', new TableIndex({ name: 'IDX_canvas_assets_lastUsedAt', columnNames: ['lastUsedAt'] }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('canvas_assets', 'IDX_canvas_assets_lastUsedAt');
    await queryRunner.dropIndex('canvas_assets', 'IDX_canvas_assets_isPublic');
    await queryRunner.dropIndex('canvas_assets', 'IDX_canvas_assets_ownerId');
    await queryRunner.dropIndex('canvas_assets', 'IDX_canvas_assets_type');
    await queryRunner.dropTable('canvas_assets');
  }
}
