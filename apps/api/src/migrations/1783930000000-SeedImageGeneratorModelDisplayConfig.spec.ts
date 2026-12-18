import { SeedImageGeneratorModelDisplayConfig1783930000000 } from './1783930000000-SeedImageGeneratorModelDisplayConfig';

describe('SeedImageGeneratorModelDisplayConfig migration', () => {
  test('seeds every current image generator model with backend-managed metadata', async () => {
    const query = jest.fn().mockResolvedValue(undefined);

    await new SeedImageGeneratorModelDisplayConfig1783930000000().up({ query } as any);

    const seededModelIds = query.mock.calls.map((call) => call[1]?.[1]).filter(Boolean);
    expect(seededModelIds).toEqual([
      'seedream-5-pro', 'nano-banana-2', 'nano-banana-pro', 'gpt-image-2',
      'nano-banana-2-lite', 'nano-banana', 'seedream-5-lite', 'seedream-4.5',
      'gpt-image-1.5', 'qwen-image-2.0', 'qwen-image', 'wan-2.7', 'wan-2.6',
      'wan-2.5', 'flux-2-klein', 'z-image-turbo', 'midjourney', 'niji',
    ]);
    expect(query.mock.calls[0][0]).toContain('ON DUPLICATE KEY UPDATE');
    expect(query.mock.calls[0][0]).toContain('`model` = `model`');
    expect(query.mock.calls[0][0]).not.toContain('`icon` = VALUES(`icon`)');
    expect(query.mock.calls[0][0]).not.toContain('`description` = VALUES(`description`)');
  });

  test('does not delete backend-maintained model metadata on rollback', async () => {
    const query = jest.fn();

    await new SeedImageGeneratorModelDisplayConfig1783930000000().down({ query } as any);

    expect(query).not.toHaveBeenCalled();
  });
});
