import {
  normalizeSeedanceReferenceAudioUrls,
  validateSeedanceReferenceAudioRequest,
} from './seedanceReferenceAudio';

describe('Seedance reference audio helpers', () => {
  it('normalizes multi-audio fields without duplicating audio_url', () => {
    const out = normalizeSeedanceReferenceAudioUrls({
      audio_url: 'https://cdn.example.com/legacy.mp3',
      reference_audio_urls: [
        'https://cdn.example.com/a.mp3',
        'https://cdn.example.com/a.mp3',
        'https://cdn.example.com/b.wav',
        'https://cdn.example.com/c.mp3',
        'https://cdn.example.com/d.mp3',
      ],
    });

    expect(out).toEqual([
      'https://cdn.example.com/a.mp3',
      'https://cdn.example.com/b.wav',
      'https://cdn.example.com/c.mp3',
    ]);
  });

  it('falls back to single audio_url for legacy requests', () => {
    expect(normalizeSeedanceReferenceAudioUrls({ audio_url: 'https://cdn.example.com/legacy.mp3' })).toEqual([
      'https://cdn.example.com/legacy.mp3',
    ]);
  });

  it('rejects invalid advanced reference audio requests', () => {
    const result = validateSeedanceReferenceAudioRequest({
      audioUrls: ['https://cdn.example.com/a.aac'],
      metas: [{ url: 'https://cdn.example.com/a.aac', duration: 5, size: 1024, mimeType: 'audio/aac' }],
      hasVisualReference: true,
      advanced: true,
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain('mp3/wav');
  });
});
