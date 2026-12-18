import { normalizeSeedanceCapabilities } from './seedanceCapabilities';

describe('Seedance catalog parameter limits', () => {
  test('enables drafts for existing 2.5 catalog rows and prevents enabling drafts on 2.0', () => {
    expect(normalizeSeedanceCapabilities('seedance-2.5', {})).toMatchObject({ supportsDraft: true });
    expect(normalizeSeedanceCapabilities('custom', { runtimeModel: 'doubao-seedance-2-5-260628' })).toMatchObject({ supportsDraft: true });
    expect(normalizeSeedanceCapabilities('seedance-2.0', { supportsDraft: true })).toMatchObject({ supportsDraft: false });
  });
  test.each(['doubao-seedance-2-0-fast-260128', 'doubao-seedance-2-0-mini-260615', 'seedance-2.0-fast'])('removes unsupported options for %s without mutating stored data', model => {
    const raw = { durations: [5, 10, 1, 2, 3, 4, 15, 30], resolutions: ['720p', '480p', '1080p', '4k'] };
    expect(normalizeSeedanceCapabilities(model, raw)).toMatchObject({ durations: [5, 10, 4, 15], resolutions: ['720p', '480p'] });
    expect(raw.durations).toContain(1);
  });
  test('retains narrower channel settings and repairs enabled references with missing counts', () => {
    expect(normalizeSeedanceCapabilities('doubao-seedance-2-0-mini-260615', {
      durations: [5, 1, 2], resolutions: ['480p'], supportsRefImages: true, maxRefImages: 3,
      supportsRefVideo: true, maxRefVideos: 0, supportsAudio: true, maxRefAudios: 0,
    })).toMatchObject({ durations: [5], resolutions: ['480p'], maxRefImages: 3, maxRefVideos: 3, maxRefAudios: 3 });
  });
  test('uses the runtime model and preserves standard 4k and 2.5 options', () => {
    expect(normalizeSeedanceCapabilities('custom-model', { runtimeModel: 'doubao-seedance-2-0-fast-260128', resolutions: ['1080p', '720p'] }).resolutions).toEqual(['720p']);
    expect(normalizeSeedanceCapabilities('doubao-seedance-2-0-260128', { resolutions: ['4k'] }).resolutions).toEqual(['4k']);
    expect(normalizeSeedanceCapabilities('doubao-seedance-2-5-260628', { durations: [-1, 4, 30], outputFormats: ['mov'], taskTypes: ['edit'] })).toMatchObject({ durations: [-1, 4, 30], outputFormats: ['mov'], taskTypes: ['edit'] });
  });
  test('leaves other providers intact', () => {
    const raw = { durations: [1, 2], resolutions: ['1080P'] };
    expect(normalizeSeedanceCapabilities('wan2.7', raw)).toBe(raw);
  });
});
