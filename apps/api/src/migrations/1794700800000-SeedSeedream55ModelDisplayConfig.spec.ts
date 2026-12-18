import { SeedSeedream55ModelDisplayConfig1794700800000 } from './1794700800000-SeedSeedream55ModelDisplayConfig';

it('adds Seedream 5.5 with its real model ID and supported controls, preserving administrator edits', async () => {
  const query = jest.fn();
  const migration = new SeedSeedream55ModelDisplayConfig1794700800000();
  await migration.up({ query } as any);
  const [sql, values] = query.mock.calls[0];
  expect(values[0]).toBe('dola-seedream-5-5-261028');
  expect(JSON.parse(values[2])).toMatchObject({ sizes: ['2K', '1.5K', '1K'], maxRefImages: 10 });
  expect(sql).toContain('ON DUPLICATE KEY UPDATE `model` = `model`');
  query.mockClear();
  await migration.down({ query } as any);
  expect(query).not.toHaveBeenCalled();
});
