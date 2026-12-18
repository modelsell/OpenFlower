import { ValidationPipe } from '@nestjs/common';
import { validate } from 'class-validator';
import { MjDrawDto } from './mjDraw.dto';

describe('MjDrawDto', () => {
  it('keeps image routing fields after the global whitelist validation', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });

    const result = await pipe.transform(
      {
        model: 'GPT_IMAGE_2',
        prompt: 'draw a mosaic',
        chinese_prompt: '绘制马赛克',
        mode: 'gpt-image-2',
        version: 'gpt-image-2',
        type: 'fast',
        scale: '1:1',
      },
      { type: 'body', metatype: MjDrawDto },
    );

    expect(result).toEqual(expect.objectContaining({ mode: 'gpt-image-2', version: 'gpt-image-2', type: 'fast', scale: '1:1' }));
  });

  it('keeps normalized WaveSpeed fields after whitelist validation', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    const payload = {
      model: 'WAN_2_7', catalogModel: 'wan-2.7', mode: 'wan-2.7', version: 'wan-2.7-image',
      prompt: 'product photo', image: ['https://example.com/ref.png'], aspectRatio: '1:1',
      quality: 'pro', width: 1024, height: 1024, seed: 42, thinkingMode: true,
    };

    const result = await pipe.transform(payload, { type: 'body', metatype: MjDrawDto });

    expect(result).toEqual(payload);
  });
});

describe('Seedream advanced image DTO options', () => {
  test('retains valid booleans and prompt optimization fields', async () => {
    const request = Object.assign(new MjDrawDto(), { model: 'dola-seedream-5-0-pro-260628', layerDecomposition: true, background: 'transparent', optimizePromptMode: 'fast', watermark: false });
    expect(await validate(request, { whitelist: true })).toEqual([]);
    expect(request).toMatchObject({ layerDecomposition: true, background: 'transparent', optimizePromptMode: 'fast', watermark: false });
  });

  test('rejects invalid booleans and enum values', async () => {
    const request = Object.assign(new MjDrawDto(), { model: 'dola-seedream-5-0-pro-260628', layerDecomposition: 'true', background: 'white', optimizePromptMode: 'turbo', watermark: 'false' });
    const errors = await validate(request);
    expect(errors.map(error => error.property).sort()).toEqual(['background', 'layerDecomposition', 'optimizePromptMode', 'watermark'].sort());
  });
});

describe('GPT Image 2.6 DTO options', () => {
  test('retains zero, false and nested references through the production whitelist', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true, transformOptions: { enableImplicitConversion: true } });
    const payload = {
      model: 'gpt-image-2.6-flare', prompt: 'edit', size: '1024x1024', quality: 'xhigh', complexity: 'low',
      outputFormat: 'webp', outputCompression: 0, moderation: 'auto', background: 'auto', n: 2,
      stream: false, partialImages: 0, safetyIdentifier: '', user: 'legacy-hash',
      images: [{ file_id: 'file-photo' }], markup: { image_url: 'https://example.com/markup.png' },
    };
    await expect(pipe.transform(payload, { type: 'body', metatype: MjDrawDto })).resolves.toEqual(payload);
    const svg = { model: 'gpt-image-2.6-flare', outputFormat: 'svg', svg: { model: 'author-model', reasoning: { effort: null } } };
    await expect(pipe.transform(svg, { type: 'body', metatype: MjDrawDto })).resolves.toEqual(svg);
  });

  test('rejects wrong types and invalid numeric bounds', async () => {
    const request = Object.assign(new MjDrawDto(), { model: 'gpt-image-2.6-flare', stream: 'false', partialImages: 4, n: 11, outputCompression: 101, frameCount: 1, frameDurationMs: 2001, complexity: 'max' });
    expect((await validate(request)).map(error => error.property).sort()).toEqual(['stream', 'partialImages', 'n', 'outputCompression', 'frameCount', 'frameDurationMs', 'complexity'].sort());
  });

  test('allows small GIF frames without relaxing the existing model dimension bounds', async () => {
    const gif = Object.assign(new MjDrawDto(), { model: 'gpt-image-2.6-flare', outputFormat: 'gif', width: 256, height: 256 });
    expect(await validate(gif)).toEqual([]);
    const legacy = Object.assign(new MjDrawDto(), { model: 'wan-2.7', width: 256, height: 5000 });
    expect((await validate(legacy)).map(error => error.property).sort()).toEqual(['height', 'width']);
  });

  test('does not turn a string false into enabled SSE with production implicit conversion', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true, transformOptions: { enableImplicitConversion: true } });
    for (const stream of ['false', 'true', 0, 1]) {
      await expect(pipe.transform({ model: 'gpt-image-2.6-flare', stream }, { type: 'body', metatype: MjDrawDto })).rejects.toThrow();
    }
    await expect(pipe.transform({ model: 'gpt-image-2.6-flare', stream: false }, { type: 'body', metatype: MjDrawDto })).resolves.toMatchObject({ stream: false });
  });
});
