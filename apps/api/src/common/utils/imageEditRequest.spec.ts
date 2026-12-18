import { promises as dns } from 'dns';
import axios from 'axios';
import { buildImageEditRequest, extractImageResult } from './imageEditRequest';

jest.mock('axios');

beforeEach(() => jest.spyOn(dns, 'lookup').mockResolvedValue([{ address: '93.184.215.14', family: 4 }] as never));
afterEach(() => jest.restoreAllMocks());

function makeGlobalConfig(overrides: Record<string, string> = {}) {
  const values = {
    imgFluxUrl: 'https://model.example.com',
    imgFluxToken: 'Bearer flux-token',
    imgNanoBananaUrl: 'https://model.example.com',
    imgNanoBananaToken: 'Bearer nano-token',
    imgSeedreamUrl: 'https://seedream.example.com',
    imgSeedreamToken: 'Bearer seedream-token',
    imgQwenImageUrl: 'https://dashscope.example.com',
    imgQwenImageToken: 'Bearer qwen-token',
    aliOssAcceleratedDomain: 'https://run-aiznt-bj.oss-accelerate.aliyuncs.com',
    ...overrides,
  };
  return {
    getConfigs: jest.fn(async (keys: string[]) => values[keys[0]]),
  };
}

describe('buildImageEditRequest reference image URL handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rewrites cdn.aiznt.com reference images to the configured OSS accelerate domain', async () => {
    const globalConfig = makeGlobalConfig();

    const result = await buildImageEditRequest(globalConfig as any, {
      modelName: 'flux-kontext-pro',
      prompt: 'extend this image',
      images: [
        'https://cdn.aiznt.com/ai/source.png?x-oss-process=image/resize,w_1024#preview',
        'https://other.example.com/ai/source.png',
      ],
      size: '1024x1024',
      scale: '1:1',
    });

    expect(result.body.image).toEqual([
      'https://run-aiznt-bj.oss-accelerate.aliyuncs.com/ai/source.png?x-oss-process=image/resize,w_1024#preview',
      'https://other.example.com/ai/source.png',
    ]);
  });

  test('uses the default OSS accelerate domain when no custom domain is configured', async () => {
    const globalConfig = makeGlobalConfig({ aliOssAcceleratedDomain: '' });

    const result = await buildImageEditRequest(globalConfig as any, {
      modelName: 'flux-kontext-pro',
      prompt: 'extend this image',
      images: ['https://cdn.aiznt.com/ai/source.png'],
      size: '1024x1024',
      scale: '1:1',
    });

    expect(result.body.image).toEqual(['https://run-aiznt-bj.oss-accelerate.aliyuncs.com/ai/source.png']);
  });

  test('uses the default OSS accelerate domain when the configured domain is the original CDN', async () => {
    const globalConfig = makeGlobalConfig({ aliOssAcceleratedDomain: 'https://cdn.aiznt.com' });

    const result = await buildImageEditRequest(globalConfig as any, {
      modelName: 'flux-kontext-pro',
      prompt: 'extend this image',
      images: ['https://cdn.aiznt.com/ai/source.png'],
      size: '1024x1024',
      scale: '1:1',
    });

    expect(result.body.image).toEqual(['https://run-aiznt-bj.oss-accelerate.aliyuncs.com/ai/source.png']);
  });

  test('uses rewritten reference image URLs in Qwen OpenAI image requests', async () => {
    const globalConfig = makeGlobalConfig({
      aliOssAcceleratedDomain: 'run-aiznt-bj.oss-accelerate.aliyuncs.com',
    });

    const result = await buildImageEditRequest(globalConfig as any, {
      modelName: 'qwen-image-2.0-1024-vision',
      prompt: 'redraw this image',
      images: ['https://cdn.aiznt.com/canvas/ref.jpg'],
      size: '1:1',
      scale: '1:1',
    });

    expect(result.body).toEqual({
      model: 'qwen-image-2.0-1024-vision',
      prompt: 'redraw this image',
      size: '1:1',
      image: ['https://run-aiznt-bj.oss-accelerate.aliyuncs.com/canvas/ref.jpg'],
    });
  });

  test('falls back to the original CDN URL when accelerated reference image preflight fails', async () => {
    (axios.head as jest.Mock).mockRejectedValueOnce(new Error('not found'));
    const globalConfig = makeGlobalConfig();

    const result = await buildImageEditRequest(globalConfig as any, {
      modelName: 'nano-banana',
      prompt: 'redraw this image',
      images: ['https://cdn.aiznt.com/canvas/missing.png'],
      size: '4K',
      scale: '16:9',
      verifyAcceleratedImages: true,
      verifyAcceleratedImageTimeoutMs: 25,
    });

    expect(axios.head).toHaveBeenCalledWith(
      'https://run-aiznt-bj.oss-accelerate.aliyuncs.com/canvas/missing.png',
      expect.objectContaining({ timeout: 25, proxy: false, maxRedirects: 0 }),
    );
    expect(result.body.image).toEqual(['https://cdn.aiznt.com/canvas/missing.png']);
  });

  test('keeps the accelerated URL when accelerated reference image preflight succeeds', async () => {
    (axios.head as jest.Mock).mockResolvedValueOnce({ status: 200 });
    const globalConfig = makeGlobalConfig();

    const result = await buildImageEditRequest(globalConfig as any, {
      modelName: 'nano-banana',
      prompt: 'redraw this image',
      images: ['https://cdn.aiznt.com/canvas/exists.png'],
      size: '4K',
      scale: '16:9',
      verifyAcceleratedImages: true,
    });

    expect(result.body.image).toEqual([
      'https://run-aiznt-bj.oss-accelerate.aliyuncs.com/canvas/exists.png',
    ]);
  });
});

describe('buildImageEditRequest WaveSpeed catalog payloads', () => {
  test.each(['gpt-image-2.5-sunburst', 'gpt-image-2.5-flare'])('routes %s through GPT Image config with native output fields', async (modelName) => {
    const globalConfig = makeGlobalConfig({ imgGptImage2Url: 'https://gpt.example.com', imgGptImage2Token: 'gpt-test-token' });
    const result = await buildImageEditRequest(globalConfig as any, {
      catalogModel: modelName, modelName, prompt: 'a product photo', images: ['https://example.com/ref.png'],
      size: '1K', scale: '16:9', quality: 'high', outputFormat: 'png', width: 1024, height: 1024, seed: 7, webSearch: true,
    });
    expect(result.url).toBe('https://gpt.example.com/v1/images/generations');
    expect(result.body).toEqual({ model: modelName, prompt: 'a product photo --ar 16:9', image: ['https://example.com/ref.png'], quality: 'high', output_format: 'png' });
    expect(globalConfig.getConfigs).toHaveBeenCalledWith(['imgGptImage2Token']);
    expect(result.body).not.toHaveProperty('response_format');
    expect(result.body).not.toHaveProperty('resolution');
    expect(result.body).not.toHaveProperty('aspect_ratio');
  });

  test('uses the Modelsell OpenAI image endpoint for catalog models', async () => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      catalogModel: 'wan-2.7', modelName: 'wan-2.7-image', prompt: 'a product photo',
      images: ['https://example.com/ref.png'], scale: '1:1', size: '2K', quality: 'pro',
      width: 1024, height: 1024, seed: 42, thinkingMode: true,
    });

    expect(result.url).toBe('https://model.example.com/v1/images/generations');
    expect(result.body).toEqual(expect.objectContaining({
      model: 'wan-2.7-image', prompt: 'a product photo', image: ['https://example.com/ref.png'],
      aspect_ratio: '1:1', resolution: '2K', quality: 'pro', width: 1024, height: 1024,
      seed: 42, thinking_mode: true, response_format: 'url',
    }));
  });

  test('maps search and output controls to snake case', async () => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      catalogModel: 'nano-banana-2', modelName: 'nano-banana-2', prompt: 'news illustration',
      scale: 'auto', size: '1K', outputFormat: 'png', webSearch: true, imageSearch: false,
    });

    expect(result.body).toEqual(expect.objectContaining({
      model: 'nano-banana-2', resolution: '1K', output_format: 'png', web_search: true, image_search: false,
    }));
    expect(result.body).not.toHaveProperty('aspect_ratio');
  });
});

describe('buildImageEditRequest image generation endpoint', () => {
  test('uses the OpenAI image generations endpoint for Qwen Image 2.0 requests', async () => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      modelName: 'qwen-image-2.0-1024-vision',
      prompt: 'a product photo',
      size: '1:1',
      scale: '1:1',
    });

    expect(result.url).toBe('https://dashscope.example.com/v1/images/generations');
    expect(result.body).toEqual({
      model: 'qwen-image-2.0-1024-vision',
      prompt: 'a product photo',
      size: '1:1',
    });
  });

  test('reads Qwen Image 2.0 results from the OpenAI image response', async () => {
    await expect(extractImageResult({
      data: [{ url: 'https://images.example.com/qwen.png' }],
    }, 'qwen-image-2.0-1024-vision')).resolves.toEqual({
      url: 'https://images.example.com/qwen.png',
    });
  });
});

describe('extractImageResult configured storage for base64 images', () => {
  // 1x1 RGBA PNG with a fully transparent red pixel.
  const transparentPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DAAAAEAQEARwbK3gAAAABJRU5ErkJggg==',
    'base64',
  );

  test.each(['local', 'r2'])('preserves transparent PNG bytes using %s storage without AliOSS', async (storageType) => {
    const url = storageType === 'local'
      ? 'https://site.example.com/uploads/canvas/transparent.png'
      : 'https://assets.example.com/canvas/transparent.png';
    const uploadService = {
      uploadBufferByConfiguredStorage: jest.fn().mockResolvedValue({ storageType, url }),
      uploadFileByAliOss: jest.fn().mockRejectedValue(new Error('AliOSS is not configured')),
    };

    const result = await extractImageResult({
      data: [{ b64_json: transparentPng.toString('base64') }],
    }, 'dola-seedream-5-0-pro-260628', {
      uploadService: uploadService as any,
      uploadDir: 'canvas',
    });

    expect(uploadService.uploadBufferByConfiguredStorage).toHaveBeenCalledTimes(1);
    expect(uploadService.uploadBufferByConfiguredStorage).toHaveBeenCalledWith({
      filename: expect.stringMatching(/^[A-Za-z0-9]{10}\.png$/),
      buffer: transparentPng,
      dir: 'canvas',
      contentType: 'image/png',
    });
    expect(uploadService.uploadFileByAliOss).not.toHaveBeenCalled();
    expect(result).toEqual({
      url,
      b64Buffer: transparentPng,
      b64Filename: uploadService.uploadBufferByConfiguredStorage.mock.calls[0][0].filename,
      b64FileType: 'png',
    });
  });

  test.each([
    { fileType: 'jpeg', ext: 'jpg', buffer: Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex') },
    { fileType: 'webp', ext: 'webp', buffer: Buffer.from('524946460c000000574542505650384c00000000', 'hex') },
  ])('uses $fileType magic bytes for the extension and content type', async ({ fileType, ext, buffer }) => {
    const url = `https://assets.example.com/aigc/result.${ext}`;
    const uploadService = {
      uploadBufferByConfiguredStorage: jest.fn().mockResolvedValue({ storageType: 'r2', url }),
      uploadFileByAliOss: jest.fn().mockRejectedValue(new Error('AliOSS is not configured')),
    };

    const result = await extractImageResult({
      data: [{ b64_json: buffer.toString('base64'), output_format: 'png' }],
    }, 'gemini-nano-banana-2.1', { uploadService: uploadService as any });

    expect(uploadService.uploadBufferByConfiguredStorage).toHaveBeenCalledTimes(1);
    expect(uploadService.uploadBufferByConfiguredStorage).toHaveBeenCalledWith({
      filename: expect.stringMatching(new RegExp(`^[A-Za-z0-9]{10}\\.${ext}$`)),
      buffer,
      dir: 'aigc',
      contentType: `image/${fileType}`,
    });
    expect(uploadService.uploadFileByAliOss).not.toHaveBeenCalled();
    expect(result).toEqual({
      url,
      b64Buffer: buffer,
      b64Filename: uploadService.uploadBufferByConfiguredStorage.mock.calls[0][0].filename,
      b64FileType: fileType,
    });
  });
});

describe('latest Modelsell image models', () => {
  beforeEach(() => jest.clearAllMocks());

  test.each([true, false])('preserves Nano Banana 2.1 and all image controls (catalog=%s)', async (catalog) => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      modelName: 'gemini-nano-banana-2.1', catalogModel: catalog ? 'gemini-nano-banana-2.1' : undefined,
      prompt: 'a product photo', images: ['https://example.com/ref.png'],
      scale: '16:9', size: '4K', outputFormat: 'png', webSearch: true, imageSearch: false,
    });
    expect(result.url).toBe('https://model.example.com/v1/images/generations');
    expect(result.headers).toEqual({ Authorization: 'Bearer nano-token' });
    expect(result.meta.isNanoBanana).toBe(true);
    expect(result.body).toEqual({
      model: 'gemini-nano-banana-2.1', prompt: 'a product photo', image: ['https://example.com/ref.png'],
      aspect_ratio: '16:9', resolution: '4K', output_format: 'png', web_search: true, image_search: false, response_format: 'url',
    });
  });

  test('defaults Nano Banana 2.1 to 1K without remapping the model ID', async () => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, { modelName: 'gemini-nano-banana-2.1', prompt: 'a product photo' });
    expect(result.body).toEqual({ model: 'gemini-nano-banana-2.1', prompt: 'a product photo', resolution: '1K', response_format: 'url' });
  });

  test.each([
    ['dola-seedream-5-0-flash-260915', true], ['dola-seedream-5-0-flash-260915', false],
    ['dola-seedream-5-0-pro-260628', true], ['dola-seedream-5-0-pro-260628', false],
  ] as [string, boolean][])('uses native single-image pixel sizes for %s (catalog=%s)', async (modelName, catalog) => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      modelName, catalogModel: catalog ? modelName : undefined, prompt: 'a product photo',
      images: ['https://example.com/ref.png'], scale: '16:9', size: '2K', outputFormat: 'jpeg',
    });
    expect(result.url).toBe('https://seedream.example.com/v1/images/generations');
    expect(result.headers).toEqual({ Authorization: 'Bearer seedream-token' });
    expect(result.meta.isSeedream).toBe(true);
    expect(result.body).toEqual({ model: modelName, prompt: 'a product photo', image: ['https://example.com/ref.png'], size: '2816x1584', n: 1, output_format: 'jpeg', response_format: 'url' });
  });

  const ratios = ['1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3', '21:9'];
  const officialSizes = {
    '1K': ['1024x1024', '1152x864', '864x1152', '1424x800', '800x1424', '1248x832', '832x1248', '1568x672'],
    '1.5K': ['1536x1536', '1792x1344', '1344x1792', '2048x1152', '1152x2048', '1872x1248', '1248x1872', '2352x1008'],
    '2K': ['2048x2048', '2368x1776', '1776x2368', '2816x1584', '1584x2816', '2496x1664', '1664x2496', '3136x1344'],
  };
  test.each(Object.entries(officialSizes).flatMap(([resolution, sizes]) => sizes.map((pixels, index) => [resolution, ratios[index], pixels])))('maps Dola %s %s to %s for both variants', async (size, scale, pixels) => {
    for (const modelName of ['dola-seedream-5-0-flash-260915', 'dola-seedream-5-0-pro-260628']) {
      const result = await buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'a product photo', size, scale });
      expect(result.body.size).toBe(pixels);
    }
  });

  test.each([undefined, 'auto'])('defaults Dola size %s to 2K and preserves explicit 1K pixels', async (size) => {
    const modelName = 'dola-seedream-5-0-flash-260915';
    const result = await buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'a product photo', size, scale: 'auto' });
    expect(result.body.size).toBe('2048x2048');
    const pixelResult = await buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'a product photo', size: '1024x1024' });
    expect(pixelResult.body.size).toBe('1024x1024');
  });

  test.each([
    ['gemini-nano-banana-2.1', 14], ['dola-seedream-5-0-flash-260915', 10], ['dola-seedream-5-0-pro-260628', 10],
  ] as [string, number][])('rejects excess references before looking up credentials for %s', async (modelName, limit) => {
    const globalConfig = makeGlobalConfig();
    await expect(buildImageEditRequest(globalConfig as any, { modelName, prompt: 'edit', images: Array(limit + 1).fill('https://example.com/ref.png') })).rejects.toThrow(`最多支持 ${limit} 张`);
    expect(globalConfig.getConfigs).not.toHaveBeenCalled();
  });

  test.each(['dola-seedream-5-0-flash-260915', 'dola-seedream-5-0-pro-260628'])('rejects unsupported Dola resolution and search controls for %s', async (modelName) => {
    for (const size of ['3K', '4K']) {
      await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', size })).rejects.toThrow('仅支持 1K、1.5K、2K');
    }
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', webSearch: true })).rejects.toThrow('不支持参数 webSearch');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', outputFormat: 'webp' })).rejects.toThrow('仅支持 PNG、JPEG');
  });

  test('keeps administrator-defined catalog models outside the local whitelist', async () => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      modelName: 'custom-image-v3', catalogModel: 'custom-image-v3', prompt: 'edit', images: Array(20).fill('https://example.com/ref.png'), size: '4K',
    });
    expect(result.body.model).toBe('custom-image-v3');
    expect(result.body.image).toHaveLength(20);
  });

  test.each(['auto', '1K', '1.5K', '2K'])('preserves layer decomposition size %s with advanced controls', async (size) => {
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      modelName: 'dola-seedream-5-0-pro-260628', prompt: 'separate the title and subject',
      images: ['https://example.com/ref.png'], layerDecomposition: true, size, scale: '16:9',
      optimizePromptMode: 'fast', watermark: false, outputFormat: 'jpeg',
    });
    expect(result.body).toEqual({
      model: 'dola-seedream-5-0-pro-260628', prompt: 'separate the title and subject', image: ['https://example.com/ref.png'],
      layer_decomposition: true, size, n: 1, optimize_prompt_options: { mode: 'fast' }, watermark: false, output_format: 'jpeg', response_format: 'url',
    });
  });

  test('defaults layer decomposition to auto and preserves explicit false controls', async () => {
    const modelName = 'dola-seedream-5-0-flash-260915';
    const result = await buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'separate layers', images: ['https://example.com/ref.png'], layerDecomposition: true });
    expect(result.body.size).toBe('auto');
    const ordinary = await buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', images: ['https://example.com/ref.png'], layerDecomposition: false, watermark: false, optimizePromptMode: 'standard' });
    expect(ordinary.body).toMatchObject({ size: '2048x2048', layer_decomposition: false, watermark: false, optimize_prompt_options: { mode: 'standard' } });
  });

  test('defaults transparent background to PNG and forwards Base64 references', async () => {
    const reference = 'data:image/png;base64,aGVsbG8=';
    const result = await buildImageEditRequest(makeGlobalConfig() as any, {
      modelName: 'dola-seedream-5-0-flash-260915', prompt: 'a transparent glass icon', images: [reference], background: 'transparent', size: '1K', verifyAcceleratedImages: true,
    });
    expect(result.body).toMatchObject({ background: 'transparent', output_format: 'png', image: [reference], size: '1024x1024' });
    expect(axios.head).not.toHaveBeenCalled();
  });

  test('rejects layer, transparency and optimization constraints before requesting generation', async () => {
    const modelName = 'dola-seedream-5-0-flash-260915';
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', background: 'auto' })).rejects.toThrow('仅支持 opaque、transparent');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'separate', layerDecomposition: true })).rejects.toThrow('必须提供参考图');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'separate', images: ['https://example.com/ref.png'], layerDecomposition: true, size: '1024x1024' })).rejects.toThrow('不支持自定义像素尺寸');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'transparent', images: ['https://example.com/ref.png'], background: 'transparent', outputFormat: 'jpeg' })).rejects.toThrow('使用 PNG 输出');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'transparent', images: ['https://example.com/1.png', 'https://example.com/2.png'], background: 'transparent' })).rejects.toThrow('1 张');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', optimizePromptMode: 'fast' })).rejects.toThrow('仅支持 standard');
    await expect(buildImageEditRequest(makeGlobalConfig() as any, { modelName, prompt: 'edit', size: '512x512' })).rejects.toThrow('921600 至 4624220');
  });
});

describe('Seedream 5.5 request contract', () => {
  const config = () => makeGlobalConfig({ imgSeedreamUrl: 'https://api.modelsell.com', imgSeedreamToken: 'Bearer seedream-token' });

  test.each([undefined, 'dola-seedream-5-5-261028'])('uses the Seedream route and documented fields with catalogModel=%s', async (catalogModel) => {
    const result = await buildImageEditRequest(config() as any, {
      modelName: 'dola-seedream-5-5-261028', catalogModel, prompt: 'a transparent red boot',
      size: '1K', scale: '1:1', outputFormat: 'png', background: 'transparent',
      images: ['https://example.com/ref.png', 'data:image/png;base64,aGVsbG8='],
      webSearch: true, thinkingMode: true,
    });
    expect(result.url).toBe('https://api.modelsell.com/v1/images/generations');
    expect(result.headers.Authorization).toBe('Bearer seedream-token');
    expect(result.meta.isSeedream).toBe(true);
    expect(result.meta.isFlux).toBe(false);
    expect(result.body).toEqual({
      model: 'dola-seedream-5-5-261028', prompt: 'a transparent red boot', size: '1024x1024',
      image: ['https://example.com/ref.png', 'data:image/png;base64,aGVsbG8='],
      output_format: 'png', background: 'transparent', response_format: 'url', watermark: false,
    });
  });

  test('does not upscale 5.5 to the legacy 3.6 megapixel minimum', async () => {
    const result = await buildImageEditRequest(config() as any, {
      modelName: 'dola-seedream-5-5-261028', prompt: 'a boot', size: '1280x720',
    });
    expect(result.body.size).toBe('1280x720');
    expect(result.body.output_format).toBe('png');
    expect(result.body.background).toBe('auto');
  });
});
