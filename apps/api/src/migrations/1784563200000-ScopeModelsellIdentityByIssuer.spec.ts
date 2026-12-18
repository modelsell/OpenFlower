import { Table, TableColumn, TableIndex } from 'typeorm';
import { ScopeModelsellIdentityByIssuer1784563200000 } from './1784563200000-ScopeModelsellIdentityByIssuer';

function identityTable(options: { issuerColumn?: boolean; legacyIndex?: boolean; scopedIndex?: boolean } = {}) {
  const columns = [new TableColumn({ name: 'userId', type: 'int' })];
  if (options.issuerColumn) columns.push(new TableColumn({ name: 'issuerOrigin', type: 'varchar' }));

  const indices: TableIndex[] = [];
  if (options.legacyIndex) {
    indices.push(new TableIndex({ name: 'IDX_generated_user', columnNames: ['userId'], isUnique: true }));
  }
  if (options.scopedIndex) {
    indices.push(new TableIndex({ name: 'IDX_generated_user_issuer', columnNames: ['userId', 'issuerOrigin'], isUnique: true }));
  }

  return new Table({ name: 'modelsell_identities', columns, indices });
}

function queryRunner(table: Table) {
  return {
    getTable: jest.fn().mockResolvedValue(table),
    addColumn: jest.fn().mockResolvedValue(undefined),
    createIndex: jest.fn().mockResolvedValue(undefined),
    dropIndex: jest.fn().mockResolvedValue(undefined),
    dropColumn: jest.fn().mockResolvedValue(undefined),
  };
}

describe('ScopeModelsellIdentityByIssuer migration', () => {
  it('finishes a partially applied migration with generated index names', async () => {
    const table = identityTable({ issuerColumn: true, legacyIndex: true });
    const runner = queryRunner(table);

    await new ScopeModelsellIdentityByIssuer1784563200000().up(runner as any);

    expect(runner.addColumn).not.toHaveBeenCalled();
    expect(runner.createIndex).toHaveBeenCalledWith(table, expect.objectContaining({ columnNames: ['userId', 'issuerOrigin'], isUnique: true }));
    expect(runner.dropIndex).toHaveBeenCalledWith(table, expect.objectContaining({ name: 'IDX_generated_user' }));
  });

  it('does nothing when the target schema is already present', async () => {
    const runner = queryRunner(identityTable({ issuerColumn: true, scopedIndex: true }));

    await new ScopeModelsellIdentityByIssuer1784563200000().up(runner as any);

    expect(runner.addColumn).not.toHaveBeenCalled();
    expect(runner.createIndex).not.toHaveBeenCalled();
    expect(runner.dropIndex).not.toHaveBeenCalled();
  });

  it('adds the column and replaces the legacy unique index on a clean schema', async () => {
    const table = identityTable({ legacyIndex: true });
    const runner = queryRunner(table);

    await new ScopeModelsellIdentityByIssuer1784563200000().up(runner as any);

    expect(runner.addColumn).toHaveBeenCalledWith(table, expect.objectContaining({ name: 'issuerOrigin' }));
    expect(runner.createIndex).toHaveBeenCalledTimes(1);
    expect(runner.dropIndex).toHaveBeenCalledTimes(1);
  });
});
