import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddModelsellSupplierGroup1794182400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn('user_modelsell_credentials', new TableColumn({
      name: 'supplierGroup', type: 'varchar', length: '128', default: "''",
    }));
    await queryRunner.addColumn('user_modelsell_credentials', new TableColumn({ name: 'encryptedManagementToken', type: 'text', isNullable: true }));
    await queryRunner.addColumn('user_modelsell_credentials', new TableColumn({ name: 'managementWorkspaceId', type: 'int', default: 0 }));
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('user_modelsell_credentials', 'managementWorkspaceId');
    await queryRunner.dropColumn('user_modelsell_credentials', 'encryptedManagementToken');
    await queryRunner.dropColumn('user_modelsell_credentials', 'supplierGroup');
  }
}
