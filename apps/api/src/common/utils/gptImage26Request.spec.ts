import axios from 'axios';
import { Readable } from 'node:stream';
import { buildImageEditRequest, executeImageEditRequest } from './imageEditRequest';
import { assertGptImage26Request, buildGptImage26Body } from './gptImage26Request';
import { consumeGptImage26Stream } from './gptImage26Stream';

jest.mock('axios');

const model = 'gpt-image-2.6-flare';
const request = { prompt: 'a blue ceramic cup' };
const config = () => ({ getConfigs: jest.fn(async ([key]: string[]) => ({ imgGptImage2Url: 'https://model.example.com', imgGptImage2Token: 'Bearer test-token' })[key]) });

describe('GPT Image 2.6 provider contract', () => {
  beforeEach(() => jest.clearAllMocks());

  test.each(['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare'])('routes %s through the GPT config and preserves native controls', async (modelName) => {
    const result = await buildImageEditRequest(config() as any, {
      modelName, catalogModel: modelName, ...request, size: '1536x1024', quality: 'max', complexity: 'low',
      outputFormat: 'webp', outputCompression: 0, background: 'transparent', moderation: 'low', n: 2,
      stream: false, safetyIdentifier: '', user: 'hashed-legacy-id',
    });
    expect(result.url).toBe('https://model.example.com/v1/images/generations');
    expect(result.headers).toEqual({ Authorization: 'Bearer test-token' });
    expect(result.meta).toMatchObject({ isGptImage2: true, isFlux: false });
    expect(result.body).toEqual({
      model: modelName, ...request, size: '1536x1024', quality: 'max', complexity: 'low', output_format: 'webp',
      output_compression: 0, background: 'transparent', moderation: 'low', n: 2, stream: false,
      safety_identifier: '', user: 'hashed-legacy-id',
    });
  });

  test('uses JSON edits with file IDs and data URLs and keeps markup separate from the base images', async () => {
    const imageReferences = [{ file_id: 'file-photo' }, { image_url: 'data:image/webp;base64,aGVsbG8=' }];
    const markup = { image_url: 'data:image/png;base64,aGVsbG8=' };
    const result = await buildImageEditRequest(config() as any, { modelName: model, ...request, imageReferences, markup, quality: 'xhigh' });
    expect(result.url).toBe('https://model.example.com/v1/images/edits');
    expect(result.body).toEqual({ model, ...request, images: imageReferences, markup, quality: 'xhigh', size: 'auto' });
    expect(axios.head).not.toHaveBeenCalled();
  });

  test.each(['raw-byok-key', 'Bearer raw-byok-key', ' bearer raw-byok-key '])('normalizes Modelsell API keys to Bearer auth (%s)', async token => {
    const globalConfig = { getConfigs: jest.fn(async ([key]: string[]) => key === 'imgGptImage2Url' ? 'https://model.example.com' : token) };
    const result = await buildImageEditRequest(globalConfig as any, { modelName: model, ...request });
    expect(result.headers.Authorization).toBe('Bearer raw-byok-key');
  });

  test('adapts legacy URL arrays to the 2.6 edit schema', async () => {
    const result = await buildImageEditRequest(config() as any, { modelName: model, ...request, images: ['https://example.com/ref.jpg'], mask: { file_id: 'file-mask' } });
    expect(result.url).toContain('/images/edits');
    expect(result.body).toEqual({ model, ...request, images: [{ image_url: 'https://example.com/ref.jpg' }], mask: { file_id: 'file-mask' }, size: 'auto' });
  });

  test('keeps GIF frame controls and SVG author settings independent from complexity', () => {
    expect(buildGptImage26Body(model, { ...request, outputFormat: 'gif', width: 256, height: 256, frameCount: 16, frameDurationMs: 20, n: 3 })).toEqual({
      model, ...request, size: '256x256', output_format: 'gif', frame_count: 16, frame_duration_ms: 20, n: 3,
    });
    expect(buildGptImage26Body(model, { ...request, outputFormat: 'svg', complexity: 'low', svg: { model: 'author-model', reasoning: { effort: null } } })).toEqual({
      model, ...request, size: 'auto', output_format: 'svg', complexity: 'low', svg: { model: 'author-model', reasoning: { effort: null } },
    });
  });

  test.each([
    [{ prompt: '' }, 'prompt'], [{ prompt: 'a'.repeat(32001) }, '32000'],
    [{ quality: 'ultra' }, 'quality'], [{ complexity: 'auto' }, 'complexity'],
    [{ n: 0 }, 'n'], [{ n: 1.5 }, 'n'], [{ outputFormat: 'webp', outputCompression: -1 }, 'outputCompression'],
    [{ outputFormat: 'png', outputCompression: 0 }, '仅支持 JPEG/WebP'],
    [{ outputFormat: 'jpeg', background: 'transparent' }, '透明背景'],
    [{ outputFormat: 'gif', frameCount: 17 }, 'frameCount'], [{ outputFormat: 'gif', frameDurationMs: 19 }, 'frameDurationMs'],
    [{ outputFormat: 'png', frameCount: 2 }, '帧参数'],
    [{ outputFormat: 'gif', stream: true }, '不支持流式'], [{ outputFormat: 'svg', partialImages: 0 }, '不支持流式'],
    [{ partialImages: 1 }, '需要 stream'], [{ stream: true, partialImages: 4 }, 'partialImages'],
    [{ size: '1025x1024' }, '16 的倍数'], [{ size: '4096x1024' }, '宽高比'], [{ width: 1024 }, '同时提供'],
    [{ width: 1024, height: 1024, size: '1536x1024' }, '不同尺寸'],
    [{ images: [] }, '1–16'], [{ image: ['invalid'] }, '有效图片 URL'],
    [{ images: [{ image_url: 'https://example.com/x.png', file_id: 'file-1' }] }, '中的一个'],
    [{ images: [{ file_id: 'file-1' }], image: ['https://example.com/x.png'] }, '不能同时提供'],
    [{ image: ['https://example.com/source.svg'] }, '仅支持 PNG'],
    [{ mask: { file_id: 'file-mask' } }, '需要至少一张底图'],
    [{ image: ['https://example.com/photo.jpg'], mask: { file_id: 'file-mask' }, markup: { file_id: 'file-markup' } }, '互斥'],
    [{ image: ['https://example.com/photo.jpg'], markup: { image_url: 'data:image/jpeg;base64,aGVsbG8=' } }, '透明 PNG'],
    [{ image: ['https://example.com/photo.jpg'], outputFormat: 'gif', mask: { file_id: 'file-mask' } }, 'GIF 不支持 mask'],
    [{ image: ['https://example.com/photo.jpg'], outputFormat: 'svg' }, '无参考图'],
    [{ outputFormat: 'svg', n: 2 }, 'n 必须为 1'],
    [{ outputFormat: 'svg', svg: {} }, 'svg.model'], [{ svg: { model: 'author' } }, '仅支持 SVG'],
    [{ outputFormat: 'svg', svg: { model: 'author', reasoning: { effort: 'invalid' } } }, 'effort'],
    [{ safetyIdentifier: 'x'.repeat(129) }, '128'],
  ])('rejects invalid combinations before submission (%j)', (options, error) => {
    expect(() => assertGptImage26Request({ ...request, ...options })).toThrow(error as string);
  });

  test('rejects excess or invalid references before looking up credentials', async () => {
    const globalConfig = config();
    await expect(buildImageEditRequest(globalConfig as any, { modelName: model, ...request, images: Array(17).fill('https://example.com/a.png') })).rejects.toThrow('最多支持 16 张');
    expect(globalConfig.getConfigs).not.toHaveBeenCalled();
  });
});

describe('GPT Image 2.6 SSE normalization', () => {
  test('reads chunked edit events, ignores previews, and preserves final metadata and usage', async () => {
    const event = { type: 'image_edit.completed', b64_json: 'ZmluYWw=', created_at: 123, output_format: 'png', usage: { total_tokens: 120 }, revised_prompt: '蓝色杯子' };
    const source = Buffer.from(`: heartbeat\r\n\r\nevent: image_edit.partial_image\r\ndata: {"b64_json":"cHJldmlldw==","partial_image_index":0}\r\n\r\ndata: ${JSON.stringify(event)}\r\n\r\ndata: [DONE]\n\n`);
    const chunks = Array.from({ length: Math.ceil(source.length / 7) }, (_, i) => source.subarray(i * 7, i * 7 + 7));
    await expect(consumeGptImage26Stream(Readable.from(chunks))).resolves.toEqual({
      data: [{ b64_json: 'ZmluYWw=', created_at: 123, output_format: 'png', usage: { total_tokens: 120 }, revised_prompt: '蓝色杯子' }],
      created: 123, output_format: 'png', usage: { total_tokens: 120 },
    });
  });

  test('accepts completion without previews and preserves all n completed outputs', async () => {
    const result = await consumeGptImage26Stream('event: image_generation.completed\ndata: {"b64_json":"b25l"}\n\nevent: image_generation.completed\ndata: {"b64_json":"dHdv"}');
    expect(result.data).toEqual([{ b64_json: 'b25l' }, { b64_json: 'dHdv' }]);
  });

  test.each([
    'data: {"type":"image_generation.partial_image","b64_json":"cHJldmlldw=="}\n\n',
    'event: error\ndata: {"message":"failed"}\n\n',
    'data: invalid json\n\n',
    'data: {"type":"image_generation.completed"}\n\n',
  ])('does not treat incomplete or failed streams as success', async source => {
    await expect(consumeGptImage26Stream(source)).rejects.toThrow();
  });

  test('requests SSE and returns normalized completed data through the shared executor', async () => {
    (axios.post as jest.Mock).mockResolvedValueOnce({ data: Readable.from(['data: {"type":"image_generation.completed","b64_json":"b25l","usage":{"total_tokens":1}}\n\n']) });
    await expect(executeImageEditRequest('https://example.com/v1/images/generations', { model, stream: true }, {}, model, { maxRetries: 0 })).resolves.toMatchObject({ data: [{ b64_json: 'b25l' }], usage: { total_tokens: 1 } });
    expect(axios.post).toHaveBeenCalledWith(expect.any(String), expect.any(Object), expect.objectContaining({ responseType: 'stream', signal: expect.any(AbortSignal) }));
  });

  test('does not retry an accepted stream after a connection failure', async () => {
    const source = Readable.from((async function* () {
      yield 'data: {"type":"image_generation.partial_image","b64_json":"cHJldmlldw=="}\n\n';
      throw Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' });
    })());
    (axios.post as jest.Mock).mockClear().mockResolvedValueOnce({ data: source });
    await expect(executeImageEditRequest('https://example.com/v1/images/generations', { model, stream: true }, {}, model)).rejects.toThrow('socket hang up');
    expect(axios.post).toHaveBeenCalledTimes(1);
  });
});
