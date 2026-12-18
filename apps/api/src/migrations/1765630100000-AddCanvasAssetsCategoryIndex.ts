import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCanvasAssetsCategoryIndex1765630100000 implements MigrationInterface {
  name = 'AddCanvasAssetsCategoryIndex1765630100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: any[] = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      ['canvas_assets', 'category'],
    );
    const hasCategory = Array.isArray(columns) && columns.length > 0;
    if (!hasCategory) {
      await queryRunner.query(`ALTER TABLE \`canvas_assets\` ADD COLUMN \`category\` varchar(16) NULL`);
    }

    const indexRows: any[] = await queryRunner.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      ['canvas_assets', 'IDX_canvas_assets_category'],
    );
    const hasIndex = Number(indexRows?.[0]?.cnt ?? 0) > 0;
    if (!hasIndex) {
      await queryRunner.query(`CREATE INDEX \`IDX_canvas_assets_category\` ON \`canvas_assets\` (\`category\`)`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const indexRows: any[] = await queryRunner.query(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      ['canvas_assets', 'IDX_canvas_assets_category'],
    );
    const hasIndex = Number(indexRows?.[0]?.cnt ?? 0) > 0;
    if (hasIndex) {
      await queryRunner.query(`DROP INDEX \`IDX_canvas_assets_category\` ON \`canvas_assets\``);
    }

    const columns: any[] = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      ['canvas_assets', 'category'],
    );
    const hasCategory = Array.isArray(columns) && columns.length > 0;
    if (hasCategory) {
      await queryRunner.query(`ALTER TABLE \`canvas_assets\` DROP COLUMN \`category\``);
    }
  }
}
