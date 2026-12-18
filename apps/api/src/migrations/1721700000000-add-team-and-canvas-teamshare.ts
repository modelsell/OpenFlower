import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTeamAndCanvasTeamshare1721700000000 implements MigrationInterface {
  name = 'AddTeamAndCanvasTeamshare1721700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \
      team (\
        id INT NOT NULL AUTO_INCREMENT,\
        ownerId INT NOT NULL,\
        name VARCHAR(100) NULL,\
        createdAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),\
        updatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),\
        PRIMARY KEY (id),\
        INDEX idx_team_ownerId (ownerId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \
      team_member (\
        id INT NOT NULL AUTO_INCREMENT,\
        teamId INT NOT NULL,\
        userId INT NOT NULL,\
        role VARCHAR(20) NOT NULL DEFAULT 'member',\
        createdAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),\
        PRIMARY KEY (id),\
        INDEX idx_team_member_teamId (teamId),\
        INDEX idx_team_member_userId (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const hasTeamId = await queryRunner.hasColumn('canvas', 'teamId');
    if (!hasTeamId) {
      await queryRunner.query(`ALTER TABLE canvas ADD COLUMN teamId INT NULL`);
    }
    const hasTeamShareActive = await queryRunner.hasColumn('canvas', 'teamShareActive');
    if (!hasTeamShareActive) {
      await queryRunner.query(`ALTER TABLE canvas ADD COLUMN teamShareActive TINYINT NULL DEFAULT 0`);
    }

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
    const hasTeamShareActive = await queryRunner.hasColumn('canvas', 'teamShareActive');
    if (hasTeamShareActive) {
      await queryRunner.query(`ALTER TABLE canvas DROP COLUMN teamShareActive`);
    }
    const hasTeamId = await queryRunner.hasColumn('canvas', 'teamId');
    if (hasTeamId) {
      await queryRunner.query(`ALTER TABLE canvas DROP COLUMN teamId`);
    }
    await queryRunner.query(`DROP TABLE IF EXISTS canvas_share_member`);
    await queryRunner.query(`DROP TABLE IF EXISTS team_member`);
    await queryRunner.query(`DROP TABLE IF EXISTS team`);
  }
}
