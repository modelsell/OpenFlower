import { SeedGptImage26Models1793923200000 } from './1793923200000-SeedGptImage26Models';

describe('GPT Image 2.6 model metadata migration', () => {
  it('registers both complete model IDs and the documented control ranges', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    await new SeedGptImage26Models1793923200000().up({ query } as any);
    const rows = query.mock.calls.map(([, params]) => ({ model: params[0], capabilities: JSON.parse(params[4]) }));

    expect(rows.map(row => row.model)).toEqual(['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare']);
    for (const row of rows) {
      expect(row.capabilities).toMatchObject({
        sizes: ['auto', '1024x1024', '1536x1024', '1024x1536'],
        maxRefImages: 16,
        outputFormats: ['png', 'jpeg', 'webp', 'gif', 'svg'],
        qualities: ['auto', 'low', 'medium', 'high', 'xhigh', 'max'],
        complexities: ['low', 'medium', 'high'],
        backgrounds: ['auto', 'opaque', 'transparent'],
        moderationLevels: ['auto', 'low'],
        maxOutputImages: 10,
        maxPartialImages: 3,
        supportsCustomSize: true,
        supportsMarkup: true,
        supportsMask: true,
        supportsStreaming: true,
      });
    }
  });

  it('preserves existing administrator settings and leaves retained task metadata on rollback', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    const migration = new SeedGptImage26Models1793923200000();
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
