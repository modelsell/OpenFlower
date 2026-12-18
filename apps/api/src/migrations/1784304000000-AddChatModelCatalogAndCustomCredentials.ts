import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from 'typeorm';

export class AddChatModelCatalogAndCustomCredentials1784304000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const displayTable = await queryRunner.getTable('model_display_config');
    if (displayTable && !displayTable.findColumnByName('categoryId')) {
      await queryRunner.addColumn('model_display_config', new TableColumn({ name: 'categoryId', type: 'int', isNullable: true }));
    }

    if (!(await queryRunner.hasTable('user_custom_chat_credentials'))) {
      await queryRunner.createTable(new Table({
        name: 'user_custom_chat_credentials',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'userId', type: 'int' },
          { name: 'baseUrl', type: 'varchar', length: '500' },
          { name: 'encryptedApiKey', type: 'text' },
          { name: 'apiKeyLastFour', type: 'varchar', length: '4', default: "''" },
          { name: 'enabled', type: 'tinyint', default: 0 },
          { name: 'createdAt', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
          { name: 'updatedAt', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          { name: 'deletedAt', type: 'datetime', isNullable: true },
        ],
      }));
      await queryRunner.createIndex('user_custom_chat_credentials', new TableIndex({
        name: 'IDX_custom_chat_credential_user',
        columnNames: ['userId'],
        isUnique: true,
      }));
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('user_custom_chat_credentials')) {
      await queryRunner.dropTable('user_custom_chat_credentials');
    }
    const displayTable = await queryRunner.getTable('model_display_config');
    if (displayTable?.findColumnByName('categoryId')) {
      await queryRunner.dropColumn('model_display_config', 'categoryId');
    }
  }
}
