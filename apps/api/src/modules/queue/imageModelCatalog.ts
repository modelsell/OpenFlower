import { HttpException, HttpStatus } from '@nestjs/common';
import { assertGptImage26Request, isGptImage26Model } from '@/common/utils/gptImage26Request';

export const GENERIC_IMAGE_MODEL_IDS = [
  'gpt-image-2.6-sunburst', 'gpt-image-2.6-flare',
  'gemini-nano-banana-2.1', 'dola-seedream-5-0-flash-260915', 'dola-seedream-5-0-pro-260628',
  'seedream-5-pro', 'nano-banana-2', 'nano-banana-pro', 'gpt-image-2',
  'nano-banana-2-lite', 'nano-banana', 'seedream-5-lite', 'seedream-4.5',
  'gpt-image-1.5', 'qwen-image-2.0', 'qwen-image', 'wan-2.7', 'wan-2.6',
  'wan-2.5', 'flux-2-klein', 'z-image-turbo',
] as const;

export type GenericImageModelId = typeof GENERIC_IMAGE_MODEL_IDS[number];
export type ImageRequestField =
  | 'aspectRatio' | 'resolution' | 'outputFormat' | 'quality' | 'width' | 'height'
  | 'seed' | 'negativePrompt' | 'promptExpansion' | 'thinkingMode' | 'webSearch' | 'imageSearch'
  | 'layerDecomposition' | 'background' | 'optimizePromptMode' | 'watermark'
  | 'complexity' | 'outputCompression' | 'moderation' | 'n' | 'frameCount' | 'frameDurationMs'
  | 'svg' | 'safetyIdentifier' | 'user' | 'stream' | 'partialImages' | 'mask' | 'markup' | 'images';

export interface BackendImageModelDefinition {
  id: GenericImageModelId;
  upstreamModel: string;
  family: 'seedream' | 'nano-banana' | 'gpt-image' | 'qwen' | 'wan' | 'flux' | 'z-image';
  maxReferenceImages: number;
  fields: ImageRequestField[];
  priceKey: string;
}

const model = (
  id: GenericImageModelId,
  upstreamModel: string,
  family: BackendImageModelDefinition['family'],
  maxReferenceImages: number,
  fields: ImageRequestField[],
  priceKey: string,
): BackendImageModelDefinition => ({ id, upstreamModel, family, maxReferenceImages, fields, priceKey });

const gptImage26Fields: ImageRequestField[] = ['quality', 'outputFormat', 'width', 'height', 'background', 'complexity', 'outputCompression', 'moderation', 'n', 'frameCount', 'frameDurationMs', 'svg', 'safetyIdentifier', 'user', 'stream', 'partialImages', 'mask', 'markup', 'images'];

export const BACKEND_IMAGE_MODEL_CATALOG: BackendImageModelDefinition[] = [
  model('gpt-image-2.6-sunburst', 'gpt-image-2.6-sunburst', 'gpt-image', 16, gptImage26Fields, 'imgGptImage2Price'),
  model('gpt-image-2.6-flare', 'gpt-image-2.6-flare', 'gpt-image', 16, gptImage26Fields, 'imgGptImage2Price'),
  model('gemini-nano-banana-2.1', 'gemini-nano-banana-2.1', 'nano-banana', 14, ['aspectRatio', 'resolution', 'outputFormat', 'webSearch', 'imageSearch'], 'imgNanoBanana21Price'),
  model('dola-seedream-5-0-flash-260915', 'dola-seedream-5-0-flash-260915', 'seedream', 10, ['aspectRatio', 'resolution', 'outputFormat', 'layerDecomposition', 'background', 'optimizePromptMode', 'watermark'], 'imgSeedream50FlashPrice'),
  model('dola-seedream-5-0-pro-260628', 'dola-seedream-5-0-pro-260628', 'seedream', 10, ['aspectRatio', 'resolution', 'outputFormat', 'layerDecomposition', 'background', 'optimizePromptMode', 'watermark'], 'imgSeedream50ProPrice'),
  model('seedream-5-pro', 'doubao-seedream-5-0', 'seedream', 10, ['aspectRatio', 'resolution', 'outputFormat'], 'imgSeedream50Price'),
  model('nano-banana-2', 'nano-banana-2', 'nano-banana', 14, ['aspectRatio', 'resolution', 'outputFormat', 'webSearch', 'imageSearch'], 'imgNanoBanana2Price'),
  model('nano-banana-pro', 'nano-banana-pro', 'nano-banana', 14, ['aspectRatio', 'resolution', 'outputFormat'], 'imgNanoBananaProPrice'),
  model('gpt-image-2', 'gpt-image-2', 'gpt-image', 16, ['aspectRatio', 'quality', 'outputFormat'], 'imgGptImage2Price'),
  model('nano-banana-2-lite', 'nano-banana-2-lite', 'nano-banana', 14, ['aspectRatio', 'resolution', 'outputFormat'], 'imgNanoBanana2LitePrice'),
  model('nano-banana', 'nano-banana', 'nano-banana', 10, ['aspectRatio', 'resolution', 'outputFormat'], 'imgNanoBananaPrice'),
  model('seedream-5-lite', 'doubao-seedream-5-0-lite', 'seedream', 10, ['aspectRatio', 'resolution', 'outputFormat'], 'imgSeedream50LitePrice'),
  model('seedream-4.5', 'doubao-seedream-4-5-251128', 'seedream', 10, ['aspectRatio', 'resolution', 'outputFormat'], 'imgSeedream45Price'),
  model('gpt-image-1.5', 'gpt-image-1.5', 'gpt-image', 5, ['aspectRatio', 'quality', 'outputFormat'], 'imgGptImagePrice'),
  model('qwen-image-2.0', 'qwen-image-2.0', 'qwen', 5, ['aspectRatio', 'resolution', 'quality', 'outputFormat'], 'imgQwenImage2Price'),
  model('qwen-image', 'qwen-image-edit-2511', 'qwen', 3, ['aspectRatio', 'resolution', 'outputFormat'], 'imgQwenImagePrice'),
  model('wan-2.7', 'wan-2.7-image', 'wan', 9, ['quality', 'aspectRatio', 'width', 'height', 'seed', 'thinkingMode'], 'imgWan27Price'),
  model('wan-2.6', 'wan-2.6-image', 'wan', 4, ['aspectRatio', 'width', 'height', 'seed', 'promptExpansion', 'negativePrompt'], 'imgWan26Price'),
  model('wan-2.5', 'wan-2.5-image', 'wan', 2, ['aspectRatio', 'width', 'height', 'seed', 'promptExpansion', 'negativePrompt'], 'imgWan25Price'),
  model('flux-2-klein', 'flux-2-klein-9b', 'flux', 4, ['aspectRatio', 'resolution', 'outputFormat', 'seed'], 'imgFlux2KleinPrice'),
  model('z-image-turbo', 'z-image-turbo', 'z-image', 0, ['aspectRatio', 'width', 'height', 'seed'], 'imgZImageTurboPrice'),
];

export function getBackendImageModel(id: string): BackendImageModelDefinition | undefined {
  return BACKEND_IMAGE_MODEL_CATALOG.find(item => item.id === id);
}

export function assertGenericImageRequest(body: Record<string, any>): BackendImageModelDefinition {
  const definition = getBackendImageModel(String(body.catalogModel || body.mode || ''));
  if (!definition) throw new HttpException('该图片模型不可用或已从生成器移除', HttpStatus.BAD_REQUEST);

  const images = Array.isArray(body.image) ? body.image : [];
  if (images.length > definition.maxReferenceImages) {
    throw new HttpException(`${definition.id} 最多支持 ${definition.maxReferenceImages} 张参考图`, HttpStatus.BAD_REQUEST);
  }

  const suppliedFields: Record<ImageRequestField, unknown> = {
    aspectRatio: body.aspectRatio, resolution: body.resolution, outputFormat: body.outputFormat,
    quality: body.quality, width: body.width, height: body.height, seed: body.seed,
    negativePrompt: body.negativePrompt, promptExpansion: body.promptExpansion,
    thinkingMode: body.thinkingMode, webSearch: body.webSearch, imageSearch: body.imageSearch,
    layerDecomposition: body.layerDecomposition, background: body.background,
    optimizePromptMode: body.optimizePromptMode, watermark: body.watermark,
    complexity: body.complexity, outputCompression: body.outputCompression, moderation: body.moderation,
    n: body.n, frameCount: body.frameCount, frameDurationMs: body.frameDurationMs, svg: body.svg,
    safetyIdentifier: body.safetyIdentifier, user: body.user, stream: body.stream, partialImages: body.partialImages,
    mask: body.mask, markup: body.markup, images: body.images,
  };
  for (const [field, value] of Object.entries(suppliedFields)) {
    if (typeof value !== 'undefined' && value !== '' && !definition.fields.includes(field as ImageRequestField)) {
      throw new HttpException(`${definition.id} 不支持参数 ${field}`, HttpStatus.BAD_REQUEST);
    }
  }
  if (isGptImage26Model(definition.id)) {
    assertGptImage26Request(body);
    return definition;
  }
  if ((body.width || body.height) && (!body.width || !body.height)) {
    throw new HttpException('自定义尺寸必须同时提供宽度和高度', HttpStatus.BAD_REQUEST);
  }
  if (body.width && (body.width < 768 || body.width > 4096 || body.height < 768 || body.height > 4096)) {
    throw new HttpException('图片宽高必须在 768 到 4096 之间', HttpStatus.BAD_REQUEST);
  }
  return definition;
}

export function imageModelPriceKey(id: string): string {
  if (id === 'gpt-image-2.5-sunburst' || id === 'gpt-image-2.5-flare') return 'imgGptImage2Price';
  if (id === 'dola-seedream-5-5-261028') return 'imgSeedream55Price';
  return getBackendImageModel(id)?.priceKey || 'imgFluxPrice';
}
