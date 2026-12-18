import { SeedGrokVideoModelDisplayConfig1784476800000 } from './1784476800000-SeedGrokVideoModelDisplayConfig';

describe('SeedGrokVideoModelDisplayConfig migration', () => {
  it('seeds both Grok models with their documented capabilities', async () => {
    const query = jest.fn().mockResolvedValue(undefined);

    await new SeedGrokVideoModelDisplayConfig1784476800000().up({ query } as any);

    expect(query).toHaveBeenCalledTimes(2);
    const firstCapabilities = JSON.parse(query.mock.calls[0][1][4]);
    expect(query.mock.calls[0][1][0]).toBe('grok-imagine-video');
    expect(query.mock.calls[1][1][0]).toBe('grok-imagine-video-1.5-preview');
    expect(firstCapabilities).toEqual(expect.objectContaining({
      inputSchema: 'generic-video',
      runtimeMode: 'grokModel',
      runtimeModel: 'grok-imagine-video',
      ratios: ['16:9', '9:16', '1:1', '2:3', '3:2'],
      durations: [6, 10],
      resolutions: ['480p', '720p'],
      maxRefImages: 1,
      supportsRefVideo: true,
      maxRefVideos: 1,
    }));
    expect(firstCapabilities.presets).toBeUndefined();
  });
});
