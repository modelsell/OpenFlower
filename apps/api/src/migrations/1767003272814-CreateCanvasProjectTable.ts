import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCanvasProjectTable1767003272814 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create canvas_project table
    await queryRunner.query(`
            CREATE TABLE \`canvas_project\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`userId\` int NOT NULL,
                \`teamId\` int NULL,
                \`name\` varchar(255) NOT NULL,
                \`description\` text NULL,
                \`theme\` varchar(50) DEFAULT 'blue',
                \`coverImage\` varchar(500) NULL,
                \`isDefault\` tinyint NOT NULL DEFAULT 0,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`deletedAt\` datetime(6) NULL,
                PRIMARY KEY (\`id\`)
            ) ENGINE=InnoDB
        `);

    // Add canvasProjectId column to canvas table
    // We use 'canvasProjectId' to distinguish from the existing 'projectId' (which seems to be different, maybe related to app project ID?)
    // If 'projectId' in canvas entity was intended for this, we could reuse it, but looking at index ['userId', 'projectId', 'canvasId'],
    // it seems 'projectId' is already used for something else (maybe legacy Project ID).
    // Let's use 'canvasProjectId' to be safe and explicit.
    await queryRunner.query(`
            ALTER TABLE \`canvas\` ADD \`canvasProjectId\` int NULL
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`canvas\` DROP COLUMN \`canvasProjectId\``);
    await queryRunner.query(`DROP TABLE \`canvas_project\``);
  }
}
