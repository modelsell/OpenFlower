import { buildSeedance20Payload, normalizeSeedance20Request } from './seedance20Request';

const model = 'doubao-seedance-2-0-260128';
const normalize = (input: Record<string, any> = {}) => normalizeSeedance20Request({ model, user_prompt: '海边日落', ...input });

describe('Seedance 2.0 request contract', () => {
  test.each([-1, 4, 5, 15])('accepts duration %s', seconds => {
    expect(normalize({ seconds }).duration).toBe(seconds);
  });
  test.each([0, 1, 2, 3, 16, 30, 4.5])('rejects unsupported duration %s', seconds => {
    expect(() => normalize({ seconds })).toThrow('4–15');
  });
  test.each(['starvideo2.0-fast', 'seedance-2.0-fast', 'dreamina-seedance-2-0-fast-ep', 'doubao-seedance-2-0-mini-260615'])('limits fast/mini resolution for %s', fastModel => {
    expect(() => normalize({ model: fastModel, resolution: '1080p' })).toThrow('480p、720p');
    expect(() => normalize({ model: fastModel, resolution: '4k' })).toThrow('480p、720p');
    expect(normalize({ model: fastModel, resolution: '720P' }).resolution).toBe('720p');
  });
  test('accepts standard 4k and rejects conflicting duration aliases', () => {
    expect(normalize({ resolution: '4k' }).resolution).toBe('4k');
    expect(() => normalize({ duration: 10, seconds: 5 })).toThrow('必须一致');
  });
  test('rejects tail-only and mixed frame/reference requests', () => {
    expect(() => normalize({ tail_image: 'https://example.com/tail.png' })).toThrow('首帧');
    expect(() => normalize({ head_image: 'https://example.com/head.png', reference_video_urls: ['https://example.com/ref.mp4'] })).toThrow('不能与全模态');
  });

  test('preserves first/last frame roles for legacy image_url/image_tail inputs', () => {
    const payload = buildSeedance20Payload(normalize({ image_url: 'https://example.com/head.png', image_tail: 'https://example.com/tail.png' }));
    expect(payload.content.filter(item => item.type === 'image_url').map(item => item.role)).toEqual(['first_frame', 'last_frame']);
  });
  test('validates all references instead of silently truncating them', () => {
    const audios = [1, 2, 3].map(i => `https://example.com/${i}.wav`);
    const images = ['https://example.com/ref.png'];
    expect(() => normalize({ images, reference_audio_urls: [...audios, 'https://example.com/4.wav'] })).toThrow('3 段音频');
    expect(() => normalize({ images, reference_audio_urls: audios, reference_audio_metas: audios.map(url => ({ url, duration: 6 })) })).toThrow('总时长');
    expect(() => normalize({ reference_audio_urls: [audios[0]] })).toThrow('参考图或参考视频');
    expect(() => normalize({ reference_video_urls: ['data:audio/wav;base64,AAAA'] })).toThrow('不支持 Data URL');
  });
  test('rejects 2.5-only options', () => {
    expect(() => normalize({ omni_reference_task_type: 'edit' })).toThrow('仅支持 Seedance 2.5');
    expect(() => normalize({ output_format: 'mov' })).toThrow('仅支持 Seedance 2.5');
  });
  test('includes the prompt when explicit content overrides shortcuts', () => {
    const content = [{ type: 'text', text: '衔接画面' }, { type: 'image_url', image_url: { url: 'https://example.com/first.png' }, role: 'first_frame' }];
    expect(buildSeedance20Payload(normalize({ content, images: ['invalid-shortcut'] })).content).toEqual(content);
  });
});
