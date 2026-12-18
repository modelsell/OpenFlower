import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class ScopeModelsellIdentityByIssuer1784563200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('modelsell_identities');
    if (!table) throw new Error('modelsell_identities table is missing');

    if (!table.findColumnByName('issuerOrigin')) {
      await queryRunner.addColumn(table, new TableColumn({ name: 'issuerOrigin', type: 'varchar', length: '255', default: "''" }));
    }

    const scopedUserIndex = table.indices.find((index) => index.isUnique && index.columnNames.join(',') === 'userId,issuerOrigin');
    if (!scopedUserIndex) {
      await queryRunner.createIndex(
        table,
        new TableIndex({ name: 'IDX_modelsell_identity_user_issuer', columnNames: ['userId', 'issuerOrigin'], isUnique: true }),
      );
    }

    const legacyUserIndex = table.indices.find((index) => index.isUnique && index.columnNames.length === 1 && index.columnNames[0] === 'userId');
    if (legacyUserIndex) await queryRunner.dropIndex(table, legacyUserIndex);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('modelsell_identities');
    if (!table) return;

    const legacyUserIndex = table.indices.find((index) => index.isUnique && index.columnNames.length === 1 && index.columnNames[0] === 'userId');
    if (!legacyUserIndex) {
      await queryRunner.createIndex(table, new TableIndex({ name: 'IDX_modelsell_identity_user', columnNames: ['userId'], isUnique: true }));
    }

    const scopedUserIndex = table.indices.find((index) => index.isUnique && index.columnNames.join(',') === 'userId,issuerOrigin');
    if (scopedUserIndex) await queryRunner.dropIndex(table, scopedUserIndex);
    if (table.findColumnByName('issuerOrigin')) await queryRunner.dropColumn(table, 'issuerOrigin');
  }
}
