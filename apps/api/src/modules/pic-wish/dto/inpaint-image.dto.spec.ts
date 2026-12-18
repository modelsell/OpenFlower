import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { InpaintImageDto } from './inpaint-image.dto';

describe('inpaint advanced controls DTO', () => {
  test('retains all supported options through validation whitelist', async () => {
    const request = plainToInstance(InpaintImageDto, {
      imageUrl: 'https://example.com/ref.png', area: { x: 0, y: 0, w: 100, h: 100 }, prompt: 'a glass icon',
      model: 'dola-seedream-5-0-pro-260628', imageWidth: 100, imageHeight: 100, size: '1K', scale: '1:1',
      background: 'transparent', optimizePromptMode: 'fast', watermark: false, layerDecomposition: false, outputFormat: 'png', extra: 'discard',
    });
    expect(await validate(request, { whitelist: true })).toEqual([]);
    expect(request).toMatchObject({ area: { x: 0, y: 0, w: 100, h: 100 }, background: 'transparent', optimizePromptMode: 'fast', watermark: false, layerDecomposition: false, outputFormat: 'png' });
    expect(request).not.toHaveProperty('extra');
  });
});


describe('inpaint GPT Image 2.6 streaming validation', () => {
  test.each([true, false, 'false', 'true'])('preserves raw stream=%j under production implicit conversion', async stream => {
    const request = plainToInstance(InpaintImageDto, {
      imageUrl: 'https://example.com/ref.png', area: { x: 0, y: 0, w: 100, h: 100 }, prompt: 'edit chair',
      model: 'gpt-image-2.6-flare', imageWidth: 100, imageHeight: 100, stream,
    }, { enableImplicitConversion: true });
    const errors = await validate(request, { whitelist: true });
    expect(request.stream).toBe(stream);
    expect(errors.some(error => error.property === 'stream')).toBe(typeof stream !== 'boolean');
  });
});
