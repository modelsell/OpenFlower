export const GPT_IMAGE_26_MODELS = ['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare'] as const
export const GPT_IMAGE_26_FORMATS = ['png', 'jpeg', 'webp', 'gif', 'svg'] as const
export const GPT_IMAGE_26_QUALITIES = ['auto', 'low', 'medium', 'high', 'xhigh', 'max'] as const
export const GPT_IMAGE_26_EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const
export const GPT_IMAGE_26_SVG_AUTHOR_MODELS = [
  'gpt-6.1-sol',
  'gpt-6.1-terra',
  'gpt-6-astra',
  'gpt-6-sol',
  'gpt-6-luna',
  'gpt-5.4',
  'gpt-5.4-mini',
] as const
export type GptImage26Reference = { image_url: string; file_id?: never } | { file_id: string; image_url?: never }
export interface GptImage26Options {
  size: string
  quality: typeof GPT_IMAGE_26_QUALITIES[number]
  complexity: 'low' | 'medium' | 'high'
  background: 'auto' | 'opaque' | 'transparent'
  outputFormat: typeof GPT_IMAGE_26_FORMATS[number]
  outputCompression?: number
  moderation: 'auto' | 'low'
  n: number
  stream: boolean
  partialImages?: number
  frameCount?: number
  frameDurationMs?: number
  svg?: { model: string; reasoning?: { effort: typeof GPT_IMAGE_26_EFFORTS[number] | null } }
  mask?: GptImage26Reference
  markup?: GptImage26Reference
}

export function isGptImage26Model(model: string) { return (GPT_IMAGE_26_MODELS as readonly string[]).includes(model) }

export function isGptImage26ReferenceUrl(value: string): boolean {
  if (value.length > 20971520) return false
  if (/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(value)) return true
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}

export function createGptImage26Options(previous: Partial<GptImage26Options> = {}): GptImage26Options {
  return {
    size: previous.size || 'auto', quality: previous.quality || 'auto', complexity: previous.complexity || 'high',
    background: previous.background || 'auto', outputFormat: previous.outputFormat || 'png', moderation: previous.moderation || 'auto',
    n: previous.n ?? 1, stream: previous.stream === true,
    ...(previous.outputCompression !== undefined ? { outputCompression: previous.outputCompression } : {}),
    ...(previous.partialImages !== undefined ? { partialImages: previous.partialImages } : {}),
    ...(previous.frameCount !== undefined ? { frameCount: previous.frameCount } : {}),
    ...(previous.frameDurationMs !== undefined ? { frameDurationMs: previous.frameDurationMs } : {}),
    ...(previous.svg ? { svg: { ...previous.svg, ...(previous.svg.reasoning ? { reasoning: { ...previous.svg.reasoning } } : {}) } } : {}),
    ...(previous.mask ? { mask: { ...previous.mask } } : {}), ...(previous.markup ? { markup: { ...previous.markup } } : {}),
  }
}

/** Clear controls that become inapplicable when the user changes the output format or references. */
export function normalizeGptImage26Options(input: Partial<GptImage26Options>, referenceCount: number): GptImage26Options {
  const options = createGptImage26Options(input)
  if (referenceCount > 0 && options.outputFormat === 'svg') options.outputFormat = 'png'
  if (!referenceCount) { delete options.mask; delete options.markup }
  if (!['png', 'webp', 'svg'].includes(options.outputFormat) && options.background === 'transparent') options.background = 'auto'
  if (!['jpeg', 'webp'].includes(options.outputFormat)) delete options.outputCompression
  if (options.outputFormat === 'gif') {
    options.frameCount ??= 9
    options.frameDurationMs ??= 200
    delete options.mask
  } else { delete options.frameCount; delete options.frameDurationMs }
  if (options.outputFormat === 'svg') options.n = 1
  else delete options.svg
  if (['gif', 'svg'].includes(options.outputFormat)) options.stream = false
  if (options.stream) options.partialImages ??= 0
  else delete options.partialImages
  return options
}

export function validateGptImage26Options(options: GptImage26Options, references: string[], prompt: string): string | undefined {
  if (!prompt.trim() || prompt.length > 32000) return '请填写创作描述，最多 32,000 个字符'
  if (references.some(url => !isGptImage26ReferenceUrl(url))) return '参考图尚未上传完成或地址无效，请使用图片 URL 或 PNG/JPEG/WebP data URI'
  if (references.length > 16) return 'GPT Image 2.6 最多支持 16 张参考图'
  if (references.some(url => /(?:\.svg|\.gif)(?:[?#]|$)/i.test(url) || /^data:image\/(?:svg\+xml|gif)/i.test(url))) return '参考图仅支持 PNG、JPEG 或 WebP'
  if (!GPT_IMAGE_26_FORMATS.includes(options.outputFormat)) return '不支持的输出格式'
  if (!GPT_IMAGE_26_QUALITIES.includes(options.quality) || !['low', 'medium', 'high'].includes(options.complexity)) return '请选择有效的质量和复杂度'
  if (!['auto', 'opaque', 'transparent'].includes(options.background) || !['auto', 'low'].includes(options.moderation)) return '请选择有效的背景和审核级别'
  if (!Number.isInteger(options.n) || options.n < 1 || options.n > 10) return '输出数量必须为 1–10'
  if (options.size !== 'auto') {
    const match = /^(\d+)x(\d+)$/.exec(options.size)
    if (!match) return '尺寸请填写 auto 或 宽x高，例如 1024x1024'
    const [width, height] = match.slice(1).map(Number)
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0 || width % 16 || height % 16) return '自定义宽高必须为正数且为 16 的倍数'
    if (options.outputFormat !== 'gif' && (width / height < 1 / 3 || width / height > 3)) return '静态图片宽高比必须在 1:3 到 3:1 之间'
  }
  if (options.background === 'transparent' && !['png', 'webp', 'svg'].includes(options.outputFormat)) return '透明背景仅支持 PNG、WebP 或 SVG'
  if (options.outputCompression !== undefined && (!['jpeg', 'webp'].includes(options.outputFormat) || !Number.isInteger(options.outputCompression) || options.outputCompression < 0 || options.outputCompression > 100)) return '压缩质量仅用于 JPEG/WebP，范围为 0–100'
  if (options.mask && options.markup) return '遮罩与涂鸦层不能同时使用'
  if ((options.mask || options.markup) && !references.length) return '遮罩或涂鸦编辑需要至少一张参考图'
  for (const overlay of [options.mask, options.markup]) {
    if (!overlay) continue
    if (!!overlay.image_url === !!overlay.file_id) return '图片引用需指定一个 URL 或文件 ID'
    if (overlay.image_url && !/^(https?:\/\/|data:image\/png;base64,)/i.test(overlay.image_url)) return '遮罩或涂鸦层请使用 PNG 图片 URL、PNG data URI 或文件 ID'
  }
  if (options.outputFormat === 'gif') {
    if (options.mask) return 'GIF 不支持遮罩，请使用涂鸦编辑'
    if (!Number.isInteger(options.frameCount ?? 9) || (options.frameCount ?? 9) < 2 || (options.frameCount ?? 9) > 16) return 'GIF 帧数必须为 2–16'
    if (!Number.isInteger(options.frameDurationMs ?? 200) || (options.frameDurationMs ?? 200) < 20 || (options.frameDurationMs ?? 200) > 2000) return '每帧时长必须为 20–2000 毫秒'
  } else if (options.frameCount !== undefined || options.frameDurationMs !== undefined) return '帧数与帧时长仅用于 GIF'
  if (options.outputFormat === 'svg' && (references.length || options.n !== 1)) return 'SVG 仅支持文字生成，输出数量必须为 1'
  if (options.svg && (options.outputFormat !== 'svg' || !options.svg.model.trim())) return 'SVG 作者配置需要 SVG 输出格式和作者模型 ID'
  if (options.svg?.reasoning?.effort && !GPT_IMAGE_26_EFFORTS.includes(options.svg.reasoning.effort)) return '请选择有效的 SVG 推理强度'
  if (['gif', 'svg'].includes(options.outputFormat) && (options.stream || options.partialImages !== undefined)) return 'GIF 和 SVG 不支持流式输出或预览'
  if (options.partialImages !== undefined && (!options.stream || !Number.isInteger(options.partialImages) || options.partialImages < 0 || options.partialImages > 3)) return '流式预览数量必须为 0–3'
}

export function buildGptImage26Payload(options: GptImage26Options): GptImage26Options {
  return createGptImage26Options(options)
}
