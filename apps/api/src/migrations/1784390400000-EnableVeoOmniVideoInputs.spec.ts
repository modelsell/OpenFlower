import { EnableVeoOmniVideoInputs1784390400000 } from './1784390400000-EnableVeoOmniVideoInputs';

describe('EnableVeoOmniVideoInputs migration', () => {
  it('enables official Omni inputs without dropping existing capabilities', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: 7, capabilities: JSON.stringify({ ratios: ['16:9'] }) }])
      .mockResolvedValueOnce(undefined);

    await new EnableVeoOmniVideoInputs1784390400000().up({ query } as any);

    const updated = JSON.parse(query.mock.calls[1][1][0]);
    expect(updated).toEqual(expect.objectContaining({
      ratios: ['16:9'],
      inputSchema: 'generic-video',
      runtimeMode: 'veoModel',
      durations: Array.from({ length: 27 }, (_, index) => index + 4),
      maxRefImages: 5,
      supportsRefVideo: true,
      maxRefVideos: 1,
    }));
  });
});
