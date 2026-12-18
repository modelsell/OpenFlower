import { SeedLatestImageModels1791331200000 } from './1791331200000-SeedLatestImageModels';

describe('latest image model metadata migration', () => {
  it('registers the exact provider IDs with supported generation controls', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    await new SeedLatestImageModels1791331200000().up({ query } as any);

    const rows = query.mock.calls.map(([, params]) => ({ model: params[0], capabilities: JSON.parse(params[5]) }));
    expect(rows.map(row => row.model)).toEqual([
      'gemini-nano-banana-2.1',
      'dola-seedream-5-0-flash-260915',
      'dola-seedream-5-0-pro-260628',
    ]);
    expect(rows[0].capabilities).toMatchObject({ sizes: ['1K', '2K', '4K'], maxRefImages: 14 });
    expect(rows[0].capabilities.ratios).toEqual(expect.arrayContaining(['1:8', '8:1', '21:9']));
    for (const row of rows.slice(1)) {
      expect(row.capabilities).toMatchObject({ sizes: ['2K', '1.5K', '1K'], maxRefImages: 10 });
      expect(row.capabilities.ratios).toEqual(expect.arrayContaining(['16:9', '9:16', '1:1']));
      expect(row.capabilities.sizes).not.toContain('4K');
      expect(row.capabilities).toMatchObject({
        supportsInteractiveEdit: true,
        supportsLayerDecomposition: true,
        supportsTransparentBackground: true,
        supportsWatermark: true,
        outputFormats: ['png', 'jpeg'],
      });
    }
    expect(rows[1].capabilities.promptOptimizationModes).toEqual(['standard']);
    expect(rows[2].capabilities.promptOptimizationModes).toEqual(['standard', 'fast']);
  });

  it('preserves existing configuration and administrator edits on upgrade and rollback', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    const migration = new SeedLatestImageModels1791331200000();
    await migration.up({ query } as any);

    for (const [sql] of query.mock.calls) {
      expect(sql).toContain('ON DUPLICATE KEY UPDATE `model` = `model`');
      expect(sql).not.toContain('VALUES(`enabled`)');
      expect(sql).not.toContain('VALUES(`capabilities`)');
    }
    query.mockClear();
    await migration.down({ query } as any);
    expect(query).not.toHaveBeenCalled();
  });
});
