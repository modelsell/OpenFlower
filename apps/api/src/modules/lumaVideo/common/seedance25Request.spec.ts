import { buildSeedance25Payload, normalizeSeedance25Request } from './seedance25Request';

const model = 'doubao-seedance-2-5-260628';
const video = 'https://example.com/reference.mp4';
const audio = 'https://example.com/reference.wav';
const normalize = (input: Record<string, any> = {}) => normalizeSeedance25Request({ model, user_prompt: '生成一段视频', ...input });

describe('Seedance 2.5 request contract', () => {
  test('creates only 480p drafts and preserves the draft flag on the wire', () => {
    expect(buildSeedance25Payload(normalize({ draft: true }))).toMatchObject({ draft: true, resolution: '480p' });
    expect(() => normalize({ draft: true, resolution: '720p' })).toThrow('仅支持 480p');
    expect(() => normalize({ draft: 'true' })).toThrow('布尔值');
    expect(() => normalize({ draft: true, service_tier: 'flex' })).toThrow('仅支持 default');
  });

  test('builds a final render with exactly one public draft reference and permitted output options', () => {
    const payload = buildSeedance25Payload({ model, draft_task_id: 'task_gateway_draft', resolution: '1080p', draft: false, output_format: 'mov', return_last_frame: true, watermark: false, service_tier: 'default', priority: 0 });
    expect(payload).toEqual({ model, content: [{ type: 'draft_task', draft_task: { id: 'task_gateway_draft' } }], resolution: '1080p', draft: false, output_format: 'mov', return_last_frame: true, watermark: false, service_tier: 'default', priority: 0 });
    expect(buildSeedance25Payload({ model, content: payload.content })).toEqual({ model, content: payload.content, resolution: '1080p', draft: false });
  });

  test.each(['prompt', 'user_prompt', 'duration', 'seconds', 'ratio', 'aspect_ratio', 'seed', 'generate_audio', 'omni_reference_task_type', 'tools', 'images', 'head_image', 'reference_video_urls', 'reference_audio_urls'])('rejects inherited %s in final requests before defaulting', key => {
    expect(() => buildSeedance25Payload({ model, draft_task_id: 'task_gateway_draft', [key]: key === 'generate_audio' ? false : key === 'seed' ? 0 : 'value' } as any)).toThrow('不能重新传入');
  });

  test.each([
    [{ draft_task_id: 'cgt-private' }, '公开 task_'],
    [{ draft_task_id: 'mvt-private' }, '公开 task_'],
    [{ draft_task_id: 'task_gateway_draft', draft: true }, 'draft: false'],
    [{ draft_task_id: 'task_gateway_draft', resolution: '720p' }, '1080p'],
    [{ draft_task_id: 'task_gateway_draft', service_tier: 'flex' }, '仅支持 default'],
    [{ content: [{ type: 'draft_task', draft_task: { id: 'task_gateway_draft' } }, { type: 'text', text: '不能重发' }] }, '只能包含一个'],
    [{ draft_task_id: 'task_gateway_draft', content: [{ type: 'draft_task', draft_task: { id: 'task_other' } }] }, '必须一致'],
  ])('rejects invalid final contracts %j', (input, message) => {
    expect(() => buildSeedance25Payload({ model, ...input } as any)).toThrow(message);
  });

  test.each([-1, 4, 15, 30])('accepts duration %s without changing it', (seconds) => {
    expect(normalize({ seconds }).duration).toBe(seconds);
  });

  test.each([0, 3, 31, 4.5, 'invalid'])('rejects invalid duration %s', (seconds) => {
    expect(() => normalize({ seconds })).toThrow('时长必须');
  });

  test('defaults automatic length, adaptive ratio and 720p', () => {
    expect(normalize()).toMatchObject({ duration: -1, ratio: 'adaptive', resolution: '720p', omni_reference_task_type: 'auto' });
  });

  test('preserves every reference including the fourth audio/video', () => {
    const images = Array.from({ length: 30 }, (_, i) => `https://example.com/${i}.png`);
    const videos = Array.from({ length: 10 }, (_, i) => `https://example.com/${i}.mp4`);
    const audios = Array.from({ length: 10 }, (_, i) => `https://example.com/${i}.wav`);
    const payload = buildSeedance25Payload(normalize({ images, reference_video_urls: videos, reference_audio_urls: audios }));
    expect(payload.content.filter(item => item.type === 'image_url').map(item => item.image_url.url)).toEqual(images);
    expect(payload.content.filter(item => item.type === 'video_url').map(item => item.video_url.url)).toEqual(videos);
    expect(payload.content.filter(item => item.type === 'audio_url').map(item => item.audio_url.url)).toEqual(audios);
    expect(() => normalize({ reference_video_urls: [...videos, video] })).toThrow('最多支持');
  });

  test('preserves first/last frame roles in native content', () => {
    const payload = buildSeedance25Payload(normalize({ head_image: 'https://example.com/first.png', tail_image: 'https://example.com/last.png' }));
    expect(payload.content.map(item => item.role).filter(Boolean)).toEqual(['first_frame', 'last_frame']);
    expect(() => normalize({ head_image: 'https://example.com/first.png', aspect_ratio: '16:9' })).toThrow('adaptive');
    expect(() => normalize({ head_image: 'https://example.com/first.png', images: ['https://example.com/ref.png'] })).toThrow('不能与全模态');
    expect(() => normalize({ tail_image: 'https://example.com/last.png' })).toThrow('需要一张首帧');
  });

  test('allows audio-only generation without inventing a prompt or visual reference', () => {
    const payload = buildSeedance25Payload(normalize({ user_prompt: '', reference_audio_urls: [audio], reference_audio_metas: [{ url: audio, duration: 30, mimeType: 'audio/wav' }] }));
    expect(payload).not.toHaveProperty('prompt');
    expect(payload.content).toEqual([{ type: 'audio_url', audio_url: { url: audio }, role: 'reference_audio' }]);
    expect(() => normalize({ user_prompt: '' })).toThrow('提示词或参考素材');
  });

  test('validates editing and extension constraints', () => {
    expect(normalize({ omni_reference_task_type: 'edit', reference_video_urls: [video] })).toMatchObject({ duration: -1, ratio: 'adaptive' });
    expect(() => normalize({ omni_reference_task_type: 'edit' })).toThrow('必须提供参考视频');
    expect(() => normalize({ omni_reference_task_type: 'edit', reference_video_urls: [video], seconds: 5 })).toThrow('时长必须为自动');
    expect(() => normalize({ omni_reference_task_type: 'extend', reference_video_urls: [video], aspect_ratio: '16:9' })).toThrow('adaptive');
    expect(normalize({ omni_reference_task_type: 'extend', reference_video_urls: [video], seconds: 30 }).duration).toBe(30);
    expect(() => normalize({ omni_reference_task_type: 'invalid' })).toThrow('任务类型');
    expect(() => normalize({ duration: 10, seconds: 5 })).toThrow('必须一致');
  });

  test('checks known media duration, aggregate duration, size and audio format', () => {
    expect(() => normalize({ omni_reference_task_type: 'edit', reference_video_urls: [video], reference_video_metas: [{ url: video, duration: 3 }] })).toThrow('4–30 秒');
    expect(() => normalize({ reference_audio_urls: [audio, `${audio}?2`], reference_audio_metas: [{ url: audio, duration: 20 }, { url: `${audio}?2`, duration: 20 }] })).toThrow('总时长');
    expect(() => normalize({ reference_audio_urls: [audio], reference_audio_metas: [{ url: audio, size: 16 * 1024 * 1024 }] })).toThrow('15MB');
    expect(() => normalize({ reference_audio_urls: [audio], reference_audio_metas: [{ url: audio, name: 'audio.ogg', mimeType: 'audio/ogg' }] })).toThrow('mp3/wav');
  });

  test('preserves explicit false, zero and output/search options at the native top level', () => {
    const payload = buildSeedance25Payload(normalize({ resolution: '1080p', output_format: 'mov', return_last_frame: true, tools: [{ type: 'web_search' }], watermark: false, generate_audio: false, priority: 0 }));
    expect(payload).toMatchObject({ resolution: '1080p', output_format: 'mov', return_last_frame: true, tools: [{ type: 'web_search' }], watermark: false, generate_audio: false, priority: 0 });
    expect(() => normalize({ output_format: 'avi' })).toThrow('输出格式');
    expect(() => normalize({ tools: [{ type: 'code_interpreter' }] })).toThrow('web_search');
  });

  test('native content overrides shortcuts while keeping its order and roles', () => {
    const content = [{ type: 'audio_url', audio_url: { url: audio }, role: 'reference_audio' }, { type: 'text', text: '围绕这段声音创作' }];
    const payload = buildSeedance25Payload(normalize({ images: ['ignored-invalid-shortcut'], content }));
    expect(payload.content).toEqual(content);
  });

  test('does not strip punctuation from prompts', () => {
    expect(buildSeedance25Payload(normalize({ user_prompt: '画面显示 `Hello`' })).content[0].text).toBe('画面显示 `Hello`');
  });

  test('rejects out-of-range upstream scheduling options locally', () => {
    expect(() => normalize({ priority: 10 })).toThrow('0–9');
    expect(() => normalize({ execution_expires_after: 60 })).toThrow('3600–259200');
    expect(() => normalize({ safety_identifier: 'x'.repeat(65) })).toThrow('64 字符');
    expect(normalize({ priority: 0, execution_expires_after: 3600, safety_identifier: 'x'.repeat(64) })).toMatchObject({ priority: 0, execution_expires_after: 3600 });
  });
});
