import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCanvasShareMember1721700000001 implements MigrationInterface {
  name = 'AddCanvasShareMember1721700000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasCanvasShareMember = await queryRunner.hasTable('canvas_share_member');
    if (!hasCanvasShareMember) {
      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS canvas_share_member (
          id INT NOT NULL AUTO_INCREMENT,
          canvasId VARCHAR(64) NOT NULL,
          userId INT NOT NULL,
          active TINYINT NOT NULL DEFAULT 1,
          createdAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
          PRIMARY KEY (id),
          INDEX idx_csm_canvasId (canvasId),
          INDEX idx_csm_userId (userId)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS canvas_share_member`);
  }
}
