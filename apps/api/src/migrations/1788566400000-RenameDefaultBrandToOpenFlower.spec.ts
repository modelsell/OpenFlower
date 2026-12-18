import { RenameDefaultBrandToOpenFlower1788566400000 } from './1788566400000-RenameDefaultBrandToOpenFlower';

describe('brand default migration', () => {
  it('renames seeded values, preserves custom content, and is idempotent', async () => {
    const rows = [
      { id: 1, configKey: 'siteName', configVal: 'OpenMosaic' },
      { id: 2, configKey: 'registerVerifyEmailTitle', configVal: 'OpenMosaic 账号验证' },
      { id: 3, configKey: 'siteTitleName', configVal: 'My creative studio' },
      { id: 4, configKey: 'registerVerifyEmailDesc', configVal: 'Custom OpenMosaic onboarding message' },
      { id: 5, configKey: 'registerSuccessEmailTeamName', configVal: 'OpenFlower' },
    ];
    const query = jest.fn(async (sql: string, params: any[]) => {
      if (sql.startsWith('SELECT')) return rows.map(row => ({ ...row }));
      expect(sql).toContain('AND BINARY `configVal` = ?');
      const [value, id, previous] = params;
      const row = rows.find(row => row.id === id && row.configVal === previous);
      if (row) row.configVal = value;
      return { affectedRows: row ? 1 : 0 };
    });
    const migration = new RenameDefaultBrandToOpenFlower1788566400000();
    await migration.up({ query } as any);
    expect(rows.map(row => row.configVal)).toEqual([
      'OpenFlower', 'OpenFlower 账号验证', 'My creative studio',
      'Custom OpenMosaic onboarding message', 'OpenFlower',
    ]);
    expect(query.mock.calls.filter(([sql]) => sql.startsWith('UPDATE'))).toHaveLength(2);
    query.mockClear();
    await migration.up({ query } as any);
    expect(query.mock.calls.filter(([sql]) => sql.startsWith('UPDATE'))).toHaveLength(0);
    query.mockClear();
    await migration.down({ query } as any);
    expect(query).not.toHaveBeenCalled();
  });
});
