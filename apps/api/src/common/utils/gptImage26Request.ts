import { HttpException, HttpStatus } from '@nestjs/common';

export interface GptImageReference {
  image_url?: string;
  file_id?: string;
}

export interface GptImageSvgOptions {
  model: string;
  reasoning?: { effort?: 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max' | null };
}

export interface GptImage26Options {
  complexity?: 'low' | 'medium' | 'high';
  outputCompression?: number;
  moderation?: 'auto' | 'low';
  n?: number;
  frameCount?: number;
  frameDurationMs?: number;
  svg?: GptImageSvgOptions;
  safetyIdentifier?: string | null;
  user?: string;
  stream?: boolean;
  partialImages?: number;
  mask?: GptImageReference;
  markup?: GptImageReference;
}

export function isGptImage26Model(model: string): boolean {
  return model === 'gpt-image-2.6-sunburst' || model === 'gpt-image-2.6-flare';
}

function invalid(message: string): never {
  throw new HttpException(`GPT Image 2.6 ${message}`, HttpStatus.BAD_REQUEST);
}

const present = (value: unknown) => value !== undefined && value !== null;

function enumValue(name: string, value: unknown, allowed: string[]): void {
  if (present(value) && !allowed.includes(value as string)) invalid(`${name} 必须为 ${allowed.join('、')}`);
}

function integerValue(name: string, value: unknown, min: number, max: number): void {
  if (present(value) && (!Number.isInteger(value) || (value as number) < min || (value as number) > max)) {
    invalid(`${name} 必须为 ${min}–${max} 的整数`);
  }
}

function assertReference(value: unknown, name: string, pngOnly = false): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(`${name} 必须是图片引用对象`);
  const ref = value as GptImageReference;
  const keys = Object.keys(ref);
  if (keys.some(key => key !== 'image_url' && key !== 'file_id') || keys.length !== 1) {
    invalid(`${name} 只能提供 image_url 或 file_id 中的一个`);
  }
  if (typeof ref.file_id === 'string' && ref.file_id.trim()) return;
  if (typeof ref.image_url !== 'string' || !ref.image_url || ref.image_url.length > 20_971_520) {
    invalid(`${name}.image_url 必须为非空图片引用且不超过 20971520 字符`);
  }
  if (ref.image_url.startsWith('data:')) {
    const accepted = pngOnly ? /^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/ : /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/;
    if (!accepted.test(ref.image_url)) invalid(`${name} ${pngOnly ? '必须为透明 PNG' : '仅支持 PNG、JPEG、WebP'} 图片`);
    return;
  }
  try {
    const url = new URL(ref.image_url);
    if (!['http:', 'https:'].includes(url.protocol)) invalid(`${name} 必须为 HTTP(S) 图片 URL、Data URL 或 file_id`);
    const ext = url.pathname.match(/\.([a-zA-Z0-9]+)$/)?.[1].toLowerCase();
    if (ext && ['svg', 'gif'].includes(ext)) invalid(`${name} ${pngOnly ? '必须为透明 PNG' : '仅支持 PNG、JPEG、WebP'} 图片`);
    if (pngOnly && ext && ['jpg', 'jpeg', 'webp'].includes(ext)) invalid(`${name} 必须为透明 PNG 图片`);
  } catch (error) {
    if (error instanceof HttpException) throw error;
    invalid(`${name} 必须为有效图片 URL`);
  }
}

function references(body: Record<string, any>): GptImageReference[] {
  if (present(body.image) && !Array.isArray(body.image)) invalid('image 必须为 URL 数组');
  if (present(body.images) && !Array.isArray(body.images)) invalid('images 必须为图片引用数组');
  if (body.image?.length && body.images?.length) invalid('image 与 images 不能同时提供');
  if (body.images?.length === 0) invalid('images 必须包含 1–16 个图片引用');
  const refs = body.images ?? (body.image || []).map((image_url: unknown) => ({ image_url }));
  if (refs.length > 16) invalid('最多支持 16 张参考图');
  refs.forEach((ref: unknown, index: number) => assertReference(ref, `images[${index}]`));
  return refs;
}

export function gptImage26Size(body: Record<string, any>): string {
  const hasWidth = present(body.width);
  const hasHeight = present(body.height);
  if (hasWidth !== hasHeight) invalid('自定义尺寸必须同时提供宽度和高度');
  if (hasWidth && (!Number.isSafeInteger(body.width) || !Number.isSafeInteger(body.height))) invalid('自定义宽高必须为整数');
  if (hasWidth && body.size && body.size !== 'auto' && body.size !== `${body.width}x${body.height}`) invalid('size 与 width/height 不能指定不同尺寸');
  const size = hasWidth ? `${body.width}x${body.height}` : (body.size ?? 'auto');
  if (size === 'auto') return size;
  if (typeof size !== 'string' || !/^\d+x\d+$/.test(size)) invalid('size 必须为 auto 或 宽x高');
  const [width, height] = size.split('x').map(Number);
  if (![width, height].every(value => Number.isSafeInteger(value) && value > 0 && value % 16 === 0)) invalid('自定义宽高必须是正整数且为 16 的倍数');
  if (body.outputFormat !== 'gif' && (width / height < 1 / 3 || width / height > 3)) invalid('静态图片宽高比必须在 1:3 到 3:1 之间');
  // Model-specific side lengths / pixel budgets are not quantified in the local integration guide.
  // The provider remains authoritative for those limits, particularly GIF frame-count × n budgets.
  return size;
}

/** Accepts the queue DTO shape; call before charging and again at the provider boundary. */
export function assertGptImage26Request(body: Record<string, any>): void {
  for (const name of ['resolution', 'aspectRatio', 'seed', 'negativePrompt', 'promptExpansion', 'thinkingMode', 'webSearch', 'imageSearch', 'layerDecomposition', 'optimizePromptMode', 'watermark', 'response_format', 'style', 'input_fidelity', 'prompt_rewriter']) {
    if (present(body[name]) && body[name] !== '') invalid(`不支持参数 ${name}`);
  }
  const prompt = body.prompt ?? body.chinese_prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || Array.from(prompt).length > 32_000) invalid('prompt 必填且最多 32000 个字符');
  enumValue('quality', body.quality, ['auto', 'low', 'medium', 'high', 'xhigh', 'max']);
  enumValue('complexity', body.complexity, ['low', 'medium', 'high']);
  enumValue('background', body.background, ['auto', 'opaque', 'transparent']);
  enumValue('outputFormat', body.outputFormat, ['png', 'jpeg', 'webp', 'gif', 'svg']);
  enumValue('moderation', body.moderation, ['auto', 'low']);
  integerValue('n', body.n, 1, 10);
  integerValue('outputCompression', body.outputCompression, 0, 100);
  integerValue('partialImages', body.partialImages, 0, 3);
  integerValue('frameCount', body.frameCount, 2, 16);
  integerValue('frameDurationMs', body.frameDurationMs, 20, 2000);
  if (present(body.stream) && typeof body.stream !== 'boolean') invalid('stream 必须为布尔值');
  if (present(body.safetyIdentifier) && (typeof body.safetyIdentifier !== 'string' || Array.from(body.safetyIdentifier).length > 128)) invalid('safetyIdentifier 最多 128 个字符');
  if (present(body.user) && typeof body.user !== 'string') invalid('user 必须为字符串');
  const refs = references(body);
  const format = body.outputFormat ?? 'png';
  gptImage26Size(body);
  if (body.background === 'transparent' && !['png', 'webp', 'svg'].includes(format)) invalid('透明背景仅支持 PNG、WebP 或 SVG');
  if (present(body.outputCompression) && !['jpeg', 'webp'].includes(format)) invalid('outputCompression 仅支持 JPEG/WebP');
  if (format !== 'gif' && (present(body.frameCount) || present(body.frameDurationMs))) invalid('帧参数仅支持 GIF 输出');
  if (body.partialImages > 0 && !body.stream) invalid('partialImages 需要 stream 为 true');
  if (['gif', 'svg'].includes(format) && (body.stream === true || present(body.partialImages))) invalid('GIF/SVG 不支持流式输出或 partialImages');
  if (present(body.mask) && present(body.markup)) invalid('mask 与 markup 互斥');
  for (const name of ['mask', 'markup']) {
    if (present(body[name])) {
      if (!refs.length) invalid(`${name} 需要至少一张底图`);
      assertReference(body[name], name, true);
    }
  }
  if (format === 'gif' && present(body.mask)) invalid('GIF 不支持 mask');
  if (format === 'svg' && (refs.length || (body.n ?? 1) !== 1)) invalid('SVG 仅支持无参考图生成且 n 必须为 1');
  if (present(body.svg)) {
    if (format !== 'svg') invalid('svg 作者配置仅支持 SVG 输出');
    const svg = body.svg;
    if (!svg || typeof svg !== 'object' || Array.isArray(svg) || typeof svg.model !== 'string' || !svg.model.trim()) invalid('svg.model 必填');
    if (Object.keys(svg).some(key => !['model', 'reasoning'].includes(key))) invalid('svg 包含不支持的配置');
    if (present(svg.reasoning)) {
      if (typeof svg.reasoning !== 'object' || Array.isArray(svg.reasoning) || Object.keys(svg.reasoning).some(key => key !== 'effort')) invalid('svg.reasoning 格式错误');
      enumValue('svg.reasoning.effort', svg.reasoning.effort, ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']);
    }
  }
}

export function buildGptImage26Body(model: string, body: Record<string, any>): Record<string, any> {
  assertGptImage26Request(body);
  const result: Record<string, any> = { model, prompt: body.prompt ?? body.chinese_prompt, size: gptImage26Size(body) };
  const refs = references(body);
  if (refs.length) result.images = refs;
  const fieldMap = {
    quality: 'quality', complexity: 'complexity', background: 'background', outputFormat: 'output_format',
    outputCompression: 'output_compression', moderation: 'moderation', n: 'n', frameCount: 'frame_count',
    frameDurationMs: 'frame_duration_ms', svg: 'svg', safetyIdentifier: 'safety_identifier', user: 'user',
    stream: 'stream', partialImages: 'partial_images', mask: 'mask', markup: 'markup',
  };
  for (const [source, target] of Object.entries(fieldMap)) {
    if (present(body[source])) result[target] = body[source];
  }
  return result;
}
