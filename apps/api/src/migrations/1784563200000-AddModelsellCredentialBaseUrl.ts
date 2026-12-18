import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddModelsellCredentialBaseUrl1784563200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('user_modelsell_credentials');
    if (table && !table.findColumnByName('baseUrl')) {
      await queryRunner.addColumn(
        'user_modelsell_credentials',
        new TableColumn({ name: 'baseUrl', type: 'varchar', length: '500', default: "'https://www.modelsell.com'" }),
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('user_modelsell_credentials');
    if (table?.findColumnByName('baseUrl')) await queryRunner.dropColumn('user_modelsell_credentials', 'baseUrl');
  }
}
