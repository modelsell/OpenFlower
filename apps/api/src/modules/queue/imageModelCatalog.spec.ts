import { BACKEND_IMAGE_MODEL_CATALOG, GENERIC_IMAGE_MODEL_IDS, assertGenericImageRequest, imageModelPriceKey } from './imageModelCatalog';

describe('backend image model catalog', () => {
  it('contains the latest Modelsell image models alongside the WaveSpeed catalog', () => {
    expect(BACKEND_IMAGE_MODEL_CATALOG).toHaveLength(21);
    expect(GENERIC_IMAGE_MODEL_IDS).toContain('wan-2.7');
    expect(GENERIC_IMAGE_MODEL_IDS).not.toContain('flux-dev' as any);
  });

  it.each([
    ['gemini-nano-banana-2.1', 14, 'imgNanoBanana21Price'],
    ['dola-seedream-5-0-flash-260915', 10, 'imgSeedream50FlashPrice'],
    ['dola-seedream-5-0-pro-260628', 10, 'imgSeedream50ProPrice'],
  ] as [string, number, string][])('retains the upstream ID and reference limits for %s', (id, maxReferences, priceKey) => {
    const request = { catalogModel: id, image: Array(maxReferences).fill('https://example.com/ref.png'), aspectRatio: '16:9', resolution: '2K', outputFormat: 'png' };
    expect(assertGenericImageRequest(request).upstreamModel).toBe(id);
    expect(imageModelPriceKey(id)).toBe(priceKey);
    expect(() => assertGenericImageRequest({ ...request, image: [...request.image, 'https://example.com/extra.png'] })).toThrow(`最多支持 ${maxReferences} 张`);
  });

  it('enforces reference limits and supported fields', () => {
    expect(() => assertGenericImageRequest({ catalogModel: 'wan-2.5', image: ['1', '2', '3'] })).toThrow('最多支持 2 张');
    expect(() => assertGenericImageRequest({ catalogModel: 'gpt-image-1.5', resolution: '4K' })).toThrow('不支持参数 resolution');
    expect(assertGenericImageRequest({ catalogModel: 'wan-2.7', width: 1024, height: 1024, thinkingMode: true }).upstreamModel).toBe('wan-2.7-image');
  });

  it('maps each new family to a stable price key', () => {
    expect(imageModelPriceKey('nano-banana-2')).toBe('imgNanoBanana2Price');
    expect(imageModelPriceKey('wan-2.7')).toBe('imgWan27Price');
    expect(imageModelPriceKey('z-image-turbo')).toBe('imgZImageTurboPrice');
    expect(imageModelPriceKey('dola-seedream-5-5-261028')).toBe('imgSeedream55Price');
    expect(imageModelPriceKey('gpt-image-2.5-sunburst')).toBe('imgGptImage2Price');
    expect(imageModelPriceKey('gpt-image-2.5-flare')).toBe('imgGptImage2Price');
    expect(imageModelPriceKey('gpt-image-2.6-sunburst')).toBe('imgGptImage2Price');
    expect(imageModelPriceKey('gpt-image-2.6-flare')).toBe('imgGptImage2Price');
  });

  it('validates 2.6 controls without applying the legacy static pixel minimum to GIF', () => {
    expect(assertGenericImageRequest({ catalogModel: 'gpt-image-2.6-flare', prompt: 'bird', outputFormat: 'gif', width: 256, height: 256, frameCount: 9 }).maxReferenceImages).toBe(16);
    expect(() => assertGenericImageRequest({ catalogModel: 'gpt-image-2.6-flare', prompt: 'bird', resolution: '2K' })).toThrow('不支持参数 resolution');
    expect(() => assertGenericImageRequest({ catalogModel: 'gpt-image-2', prompt: 'bird', complexity: 'low' })).toThrow('不支持参数 complexity');
    expect(() => assertGenericImageRequest({ catalogModel: 'wan-2.7', width: 256, height: 256 })).toThrow('768');
  });
});
