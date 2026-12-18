import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddLumaVideoModelsellOwner1784649600000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('luma_video');
    if (table && !table.findColumnByName('modelsellOwnerUserId')) {
      await queryRunner.addColumn(
        'luma_video',
        new TableColumn({ name: 'modelsellOwnerUserId', type: 'int', isNullable: true, comment: 'Modelsell credential owner user id' }),
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('luma_video');
    if (table?.findColumnByName('modelsellOwnerUserId')) await queryRunner.dropColumn('luma_video', 'modelsellOwnerUserId');
  }
}
