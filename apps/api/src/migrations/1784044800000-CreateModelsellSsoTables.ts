import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from 'typeorm';

export class CreateModelsellSsoTables1784044800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'user_modelsell_credentials',
      new TableColumn({ name: 'source', type: 'varchar', length: '32', default: "'manual'" }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'modelsell_identities',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'userId', type: 'int' },
          { name: 'modelsellUserId', type: 'varchar', length: '64' },
          { name: 'verifiedEmail', type: 'varchar', length: '64', default: "''" },
          { name: 'createdAt', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
          { name: 'updatedAt', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          { name: 'deletedAt', type: 'datetime', isNullable: true },
        ],
      }),
    );
    await queryRunner.createIndex('modelsell_identities', new TableIndex({ name: 'IDX_modelsell_identity_user', columnNames: ['userId'], isUnique: true }));
    await queryRunner.createIndex(
      'modelsell_identities',
      new TableIndex({ name: 'IDX_modelsell_identity_external', columnNames: ['modelsellUserId'], isUnique: true }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'modelsell_sso_states',
        columns: [
          { name: 'id', type: 'int', isPrimary: true, isGenerated: true, generationStrategy: 'increment' },
          { name: 'stateHash', type: 'char', length: '64' },
          { name: 'redirectPath', type: 'varchar', length: '512', default: "'/home'" },
          { name: 'expiresAt', type: 'datetime' },
          { name: 'consumedAt', type: 'datetime', isNullable: true },
          { name: 'createdAt', type: 'datetime', default: 'CURRENT_TIMESTAMP' },
          { name: 'updatedAt', type: 'datetime', default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' },
          { name: 'deletedAt', type: 'datetime', isNullable: true },
        ],
      }),
    );
    await queryRunner.createIndex('modelsell_sso_states', new TableIndex({ name: 'IDX_modelsell_sso_state_hash', columnNames: ['stateHash'], isUnique: true }));
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('modelsell_sso_states');
    await queryRunner.dropTable('modelsell_identities');
    await queryRunner.dropColumn('user_modelsell_credentials', 'source');
  }
}
