import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class EnhancedVideoOwner1795500000001 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.createTable(new Table({ name: 'enhanced_video_owner', columns: [
      { name: 'jobId', type: 'varchar', length: '128', isPrimary: true },
      { name: 'userId', type: 'int' },
    ] }), true);
  }
  async down(queryRunner: QueryRunner) { await queryRunner.dropTable('enhanced_video_owner', true); }
}
