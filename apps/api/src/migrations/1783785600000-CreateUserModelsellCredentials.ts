import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateUserModelsellCredentials1783785600000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(new Table({
      name: 'user_modelsell_credentials',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
        { name: 'userId', type: 'int' },
        { name: 'encryptedApiKey', type: 'text' },
        { name: 'apiKeyLastFour', type: 'varchar', length: '4', default: "''" },
        { name: 'enabled', type: 'tinyint', default: 0 },
        { name: 'createdAt', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
        { name: 'updatedAt', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
        { name: 'deletedAt', type: 'datetime', isNullable: true },
      ],
    }));
    await queryRunner.createIndex('user_modelsell_credentials', new TableIndex({ name: 'IDX_modelsell_credential_user', columnNames: ['userId'], isUnique: true }));
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_modelsell_credentials');
  }
}
