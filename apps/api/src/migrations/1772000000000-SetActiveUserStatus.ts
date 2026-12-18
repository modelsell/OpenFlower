import { MigrationInterface, QueryRunner } from 'typeorm';

export class SetActiveUserStatus1772000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Update all existing users to status 1 (ACTIVE) to ensure they are not blocked by the new gate
    await queryRunner.query(`UPDATE users SET status = 1`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Intentionally left blank
  }
}
