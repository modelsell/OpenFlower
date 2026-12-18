import { assertSeedream55Request, resolveSeedream55Size } from './seedream55';

describe('Seedream 5.5 image parameters', () => {
  it.each(['1K', '1.5K', '2K'])('supports %s across the advertised aspect ratios', (resolution) => {
    for (const ratio of ['1:16', '1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9', '16:1']) {
      const [width, height] = resolveSeedream55Size(resolution, ratio).split('x').map(Number);
      const [a, b] = ratio.split(':').map(Number);
      expect(width * height).toBeGreaterThanOrEqual(921600);
      expect(width * height).toBeLessThanOrEqual(4624220);
      expect(Math.abs(width / height - a / b)).toBeLessThan(0.01);
    }
  });

  it('keeps legal small images and rejects old 3K/4K presets and invalid pixels', () => {
    expect(resolveSeedream55Size()).toBe('2K');
    expect(resolveSeedream55Size('1.5K', 'auto')).toBe('1.5K');
    expect(resolveSeedream55Size('1280x720', '1:1')).toBe('1280x720');
    expect(resolveSeedream55Size('2048x1152')).toBe('2048x1152');
    for (const size of ['3K', '4K', 'auto', '1024x512', '4096x4096', '16000x100', 'bogus']) {
      expect(() => resolveSeedream55Size(size)).toThrow('Seedream 5.5');
    }
    for (const ratio of ['17:1', '1:17', '1:0', '0:0', 'foo']) {
      expect(() => resolveSeedream55Size('1K', ratio)).toThrow('Seedream 5.5');
    }
  });

  it('validates reference images, prompt and transparent PNG before charging', () => {
    const valid = { prompt: 'red boot', images: Array(10).fill('https://example.com/ref.png'), background: 'transparent', outputFormat: 'png' };
    expect(() => assertSeedream55Request(valid)).not.toThrow();
    expect(() => assertSeedream55Request({ ...valid, images: ['data:image/png;base64,aGVsbG8='] })).not.toThrow();
    expect(() => assertSeedream55Request({ ...valid, images: Array(11).fill('https://example.com/ref.png') })).toThrow('最多支持 10');
    expect(() => assertSeedream55Request({ ...valid, images: ['blob:temporary'] })).toThrow('参考图');
    expect(() => assertSeedream55Request({ ...valid, prompt: ' ' })).toThrow('请输入');
    expect(() => assertSeedream55Request({ ...valid, outputFormat: 'webp' })).toThrow('PNG 或 JPEG');
    expect(() => assertSeedream55Request({ ...valid, outputFormat: 'jpeg' })).toThrow('透明背景须使用 PNG');
  });
});
