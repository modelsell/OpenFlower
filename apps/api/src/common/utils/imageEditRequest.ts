import { validatePublicHttpUrl, createPublicOnlyAgents } from './publicHttpTarget';
/**
 * 图编辑模型统一请求工具
 * ─────────────────────────────────────────────────────────────
 * 抽取自 midjourney.service.ts:sendDrawCommand 的非 mj/niji 分支（行 587-782）。
 * 同时供 midjourney（图像生成）与 pic-wish（局部重绘 inpaint）复用，消除请求构造逻辑漂移。
 *
 * 覆盖能力：
 *  1. 按 model 名路由到正确的 URL/Token GlobalConfig key
 *  2. 按模型构造 OpenAI 兼容请求体
 *  3. axios.post 的双层超时（axios timeout + withTimeout 硬超时）
 *  4. 瞬态网络错误 2 次重试（TLS / ECONNRESET / socket hang up 等）
 *  5. 每次请求新建 https.Agent({ keepAlive: false }) 避免复用损坏的 TLS session
 *  6. 响应解析（b64_json → OSS / 标准 data[].url）
 *
 * 不覆盖：
 *  - midjourney 的 b64_json 直接写 midjourneyEntity 表的快捷路径（由调用方处理）
 *  - mj/niji 代理路径（与本 util 无关，midjourney 自己保留）
 *  - pic-wish 的 jimp 画红框 / mask 回贴（业务逻辑，调用方保留）
 *
 * 调用方依赖注入：GlobalConfigService（必需）+ UploadService（b64_json 处理可选）
 */
import { HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';
import * as https from 'https';
import type { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import type { UploadService } from '@/modules/upload/upload.service';
import { createSafeLogger } from './safeLogger';
import { assertGenericImageRequest } from '@/modules/queue/imageModelCatalog';
import { buildGptImage26Body, GptImage26Options, GptImageReference, isGptImage26Model } from './gptImage26Request';
import { detectImageOutputFormat } from './imageOutputFormat';
import { consumeGptImage26Stream } from './gptImage26Stream';
import { assertSeedream55Request, isSeedream55, resolveSeedream55Size } from './seedream55';

const imageEditLogger = createSafeLogger('ImageEditRequest');

// ─── 类型 ────────────────────────────────────────────────────

export interface BuildImageEditRequestParams extends GptImage26Options {
  /** 模型 version 字段，与前端选择/midjourney_entity 中保持一致，如 "qwen-image-2.0-1024-vision"、"gpt-image-2"、"nano-banana-pro"、"seedream-5-0-..."、"flux-kontext-pro" */
  modelName: string;
  /** 稳定的 WaveSpeed 对齐目录 ID；存在时统一走 Modelsell OpenAI 兼容图片接口。 */
  catalogModel?: string;
  /** 用户最终 prompt（已拼接好 ref 等） */
  prompt: string;
  /** 参考图 URL 数组，支持公网 HTTP(S) URL，部分模型也支持 Base64 Data URL。 */
  images?: string[];
  /** GPT Image 2.6 JSON references, including provider file IDs. */
  imageReferences?: GptImageReference[];
  /** 尺寸字段，可直接传 "1024x1024" 或 "2K" 等 */
  size?: string | null;
  /** 长宽比，如 "16:9"、"1:1"。Qwen / NanoBanana / Seedream 需要 */
  scale?: string | null;
  outputFormat?: string | null;
  quality?: string | null;
  width?: number | null;
  height?: number | null;
  seed?: number | null;
  negativePrompt?: string | null;
  promptExpansion?: boolean;
  thinkingMode?: boolean;
  webSearch?: boolean;
  imageSearch?: boolean;
  layerDecomposition?: boolean;
  background?: 'auto' | 'opaque' | 'transparent';
  optimizePromptMode?: 'standard' | 'fast';
  watermark?: boolean;
  /** 参考图改写为 OSS accelerate 后是否先 HEAD 预检，不可达则回退原 URL */
  verifyAcceleratedImages?: boolean;
  /** HEAD 预检超时，默认 1000ms */
  verifyAcceleratedImageTimeoutMs?: number;
}

export interface BuildImageEditRequestResult {
  url: string;
  headers: Record<string, string>;
  body: any;
  /** 模型元信息，便于调用方判断是否走 b64_json 等特殊路径 */
  meta: {
    isQwenImage2: boolean;
    isGptImage2: boolean;
    isGptImage1: boolean;
    isNanoBanana: boolean;
    isNanoBananaPro: boolean;
    isSeedream: boolean;
    isFlux: boolean;
  };
}

export interface ExecuteImageEditRequestOptions {
  /** 重试次数，默认 2 */
  maxRetries?: number;
  /** 首次 axios timeout，默认 300000ms */
  firstAxiosTimeoutMs?: number;
  /** 首次 withTimeout 硬超时，默认 360000ms */
  firstHardTimeoutMs?: number;
  /** 重试 axios timeout，默认 60000ms */
  retryAxiosTimeoutMs?: number;
  /** 重试 withTimeout 硬超时，默认 75000ms */
  retryHardTimeoutMs?: number;
  /** 日志标签，便于区分调用源（"sendDrawCommand" / "inpaintWithRedBox" 等） */
  logTag?: string;
}

export interface ExtractImageResultOptions {
  /** 调用方提供 UploadService 后才能处理 b64_json */
  uploadService?: UploadService;
  /** OSS 目录，midjourney 用 'aigc'，pic-wish 用 'canvas' */
  uploadDir?: string;
}

export interface ImageEditResult {
  /** 最终图片 URL（无论上游是 url 还是 b64_json 都已落地为 URL） */
  url: string;
  /** 若上游返回 b64_json 并已上传 OSS，则带回 buffer 给调用方用于直接写 DB（避免下载再上传） */
  b64Buffer?: Buffer;
  /** b64 → OSS 时使用的文件名（含扩展名） */
  b64Filename?: string;
  /** b64 文件类型（jpeg/png/webp） */
  b64FileType?: 'jpeg' | 'png' | 'webp' | 'gif' | 'svg';
}

// ─── 内部工具 ─────────────────────────────────────────────────

const DEFAULT_MODEL_REFERENCE_ACCELERATED_DOMAIN = 'run-aiznt-bj.oss-accelerate.aliyuncs.com';

// Dola Seedream 5.0 Flash/Pro share the official 1K/1.5K/2K size table.
// Send pixels explicitly: older Modelsell adapters map Flash to the Lite table.
const DOLA_SEEDREAM_5_SIZES: Record<string, Record<string, string>> = {
  '1K': { '1:1': '1024x1024', '4:3': '1152x864', '3:4': '864x1152', '16:9': '1424x800', '9:16': '800x1424', '3:2': '1248x832', '2:3': '832x1248', '21:9': '1568x672' },
  '1.5K': { '1:1': '1536x1536', '4:3': '1792x1344', '3:4': '1344x1792', '16:9': '2048x1152', '9:16': '1152x2048', '3:2': '1872x1248', '2:3': '1248x1872', '21:9': '2352x1008' },
  '2K': { '1:1': '2048x2048', '4:3': '2368x1776', '3:4': '1776x2368', '16:9': '2816x1584', '9:16': '1584x2816', '3:2': '2496x1664', '2:3': '1664x2496', '21:9': '3136x1344' },
};

function dolaSeedream5Size(size?: string | null, scale?: string | null): string {
  const value = String(size || '').trim();
  if (/^\d+x\d+$/i.test(value)) {
    const [width, height] = value.toLowerCase().split('x').map(Number);
    const pixels = width * height;
    if (pixels < 921600 || pixels > 4624220 || width / height < 1 / 16 || width / height > 16 || !Number.isFinite(pixels)) {
      throw new HttpException('Seedream 5.0 自定义尺寸必须为 921600 至 4624220 像素，宽高比在 1:16 至 16:1 之间', HttpStatus.BAD_REQUEST);
    }
    return value.toLowerCase();
  }
  const resolution = value && value.toLowerCase() !== 'auto' ? value.toUpperCase() : '2K';
  const aspectRatio = scale && scale !== 'auto' ? scale : '1:1';
  const pixelSize = DOLA_SEEDREAM_5_SIZES[resolution]?.[aspectRatio];
  if (!pixelSize) {
    throw new HttpException('Dola Seedream 5.0 仅支持 1K、1.5K、2K 和标准图片比例', HttpStatus.BAD_REQUEST);
  }
  return pixelSize;
}

/** 判断是否为可安全重试的瞬态网络错误（TLS 握手失败、连接重置等）。
 *  与 midjourney.service 内部 isRetryableNetworkError 一致。 */
function isRetryableNetworkError(e: any): boolean {
  const code = String(e?.code || '').toLowerCase();
  const msg = String(e?.message || '').toLowerCase();
  return (
    ['econnreset', 'etimedout', 'econnrefused', 'epipe'].includes(code) ||
    msg.includes('socket disconnected') ||
    msg.includes('socket hang up') ||
    msg.includes('tls') ||
    msg.includes('network socket') ||
    msg.includes('before secure')
  );
}

/** 软硬双层超时包装：axios 自带 timeout 控制网络层，withTimeout 控制整体上限。 */
function withTimeout<T>(promise: Promise<T>, ms: number, errorMsg: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(errorMsg)), ms);
    promise
      .then((val) => { clearTimeout(timer); resolve(val); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}

function generateRandomFileName(extension: string): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const ext = extension.startsWith('.') ? extension : `.${extension}`;
  let r = '';
  for (let i = 0; i < 10; i++) r += characters.charAt(Math.floor(Math.random() * characters.length));
  return `${r}${ext}`;
}

export function rewriteReferenceImageUrlForModel(url: string, acceleratedDomain?: string): string {
  try {
    const source = new URL(url);
    if (source.hostname.toLowerCase() !== 'cdn.aiznt.com') return url;

    const configuredTarget = String(acceleratedDomain || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    const target = configuredTarget && configuredTarget.toLowerCase() !== source.hostname.toLowerCase()
      ? configuredTarget
      : DEFAULT_MODEL_REFERENCE_ACCELERATED_DOMAIN;
    if (!target) return url;

    source.protocol = 'https:';
    source.host = target;
    return source.toString();
  } catch {
    return url;
  }
}

function safeUrlForLog(url: string): string {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return '[invalid-url]';
  }
}

async function isHttpUrlReachable(url: string, timeoutMs: number): Promise<boolean> {
  const agents = createPublicOnlyAgents(false);
  try {
    const target = await validatePublicHttpUrl(url);
    const res = await axios.head(target, {
      ...agents,
      signal: AbortSignal.timeout(timeoutMs),
      timeout: timeoutMs,
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 300,
    });
    const ok = res.status >= 200 && res.status < 300;
    imageEditLogger.debug('reference_image_preflight', { status: res.status, ok, url: safeUrlForLog(url) });
    return ok;
  } catch (err: any) {
    imageEditLogger.warn('reference_image_preflight_failed', { url: safeUrlForLog(url), timeoutMs, reason: err?.message || err });
    return false;
  } finally {
    agents.httpAgent.destroy();
    agents.httpsAgent.destroy();
  }
}

async function rewriteReferenceImageUrlForModelWithFallback(
  url: string,
  acceleratedDomain: string | undefined,
  verifyAccelerated: boolean,
  timeoutMs: number,
): Promise<string> {
  const rewritten = rewriteReferenceImageUrlForModel(url, acceleratedDomain);
  if (!verifyAccelerated || rewritten === url) return rewritten;
  const reachable = await isHttpUrlReachable(rewritten, timeoutMs);
  if (reachable) {
    imageEditLogger.debug('reference_image_accelerated', { url: safeUrlForLog(rewritten) });
    return rewritten;
  }
  imageEditLogger.warn('reference_image_fallback', { url: safeUrlForLog(url), accelerated: safeUrlForLog(rewritten) });
  return url;
}

// ─── 公开 API ─────────────────────────────────────────────────

/**
 * 按 model 名构造图编辑请求的 url/headers/body。
 * 完全等价于 midjourney.service.ts:sendDrawCommand 的非 mj/niji 分支字段构造。
 */
export async function buildImageEditRequest(
  globalConfig: GlobalConfigService,
  params: BuildImageEditRequestParams,
): Promise<BuildImageEditRequestResult> {
  const { modelName, prompt, images, size, scale } = params;
  const ver = String(modelName || '').toLowerCase();
  const isCatalogRequest = Boolean(params.catalogModel);
  const isNanoBanana21 = ver === 'gemini-nano-banana-2.1';
  const isDolaSeedream5 = ver === 'dola-seedream-5-0-flash-260915' || ver === 'dola-seedream-5-0-pro-260628';
  const isGptImage26 = isGptImage26Model(ver);
  if (isGptImage26) {
    assertGenericImageRequest({ ...params, catalogModel: ver, image: images, images: params.imageReferences });
  }
  if (isNanoBanana21 || isDolaSeedream5) {
    assertGenericImageRequest({
      catalogModel: ver, image: images,
      outputFormat: params.outputFormat ?? undefined, quality: params.quality ?? undefined,
      width: params.width ?? undefined, height: params.height ?? undefined, seed: params.seed ?? undefined,
      negativePrompt: params.negativePrompt ?? undefined, promptExpansion: params.promptExpansion,
      thinkingMode: params.thinkingMode, webSearch: params.webSearch, imageSearch: params.imageSearch,
      layerDecomposition: params.layerDecomposition, background: params.background,
      optimizePromptMode: params.optimizePromptMode, watermark: params.watermark,
    });
    if (isNanoBanana21 && size && !['1K', '2K', '4K'].includes(size.toUpperCase())) {
      throw new HttpException('Gemini Nano Banana 2.1 仅支持 1K、2K、4K 分辨率', HttpStatus.BAD_REQUEST);
    }
    if (params.outputFormat && !['png', 'jpeg'].includes(params.outputFormat)) {
      throw new HttpException('该模型仅支持 PNG、JPEG 输出格式', HttpStatus.BAD_REQUEST);
    }
    if (isDolaSeedream5) {
      if (params.background && !['opaque', 'transparent'].includes(params.background)) {
        throw new HttpException('Seedream 5.0 background 仅支持 opaque、transparent', HttpStatus.BAD_REQUEST);
      }
      if (params.layerDecomposition && !images?.length) {
        throw new HttpException('图层拆分必须提供参考图', HttpStatus.BAD_REQUEST);
      }
      if (params.layerDecomposition && size && !['auto', '1K', '1.5K', '2K'].includes(size)) {
        throw new HttpException('图层拆分仅支持 auto、1K、1.5K、2K，不支持自定义像素尺寸', HttpStatus.BAD_REQUEST);
      }
      if (params.background === 'transparent' && (images?.length !== 1 || (params.outputFormat && params.outputFormat !== 'png'))) {
        throw new HttpException('透明背景必须提供 1 张带透明通道的参考图并使用 PNG 输出', HttpStatus.BAD_REQUEST);
      }
      if (ver === 'dola-seedream-5-0-flash-260915' && params.optimizePromptMode === 'fast') {
        throw new HttpException('Seedream 5.0 Flash 提示词优化仅支持 standard', HttpStatus.BAD_REQUEST);
      }
    }
  }

  // 模型识别
  const isNanoBananaPro = ver.startsWith('nano-banana-pro');
  const isNanoBanana = !isNanoBananaPro && (ver.startsWith('nano-banana') || isNanoBanana21);
  const isGptImage25 = ver === 'gpt-image-2.5-sunburst' || ver === 'gpt-image-2.5-flare';
  const isGptImage2 = ver === 'gpt-image-2' || isGptImage25 || isGptImage26;
  const isGptImage1 = ver === 'gpt-image' || ver === 'gpt-image-1.5';
  const isQwenImage2 = ver.startsWith('qwen-image-2.0');
  const isSeedream55Model = isSeedream55(ver);
  const isSeedream = ver.startsWith('seedream') || ver.startsWith('doubao-seedream') || ver.startsWith('dola-seedream');
  const isFlux = !isNanoBananaPro && !isNanoBanana && !isGptImage2 && !isGptImage1 && !isQwenImage2 && !isSeedream;

  const urlKey = isNanoBananaPro ? 'imgNanoBananaProUrl'
    : isNanoBanana ? 'imgNanoBananaUrl'
    : isGptImage2 ? 'imgGptImage2Url'
    : isGptImage1 ? 'imgGptImageUrl'
    : isQwenImage2 ? 'imgQwenImageUrl'
    : isSeedream ? 'imgSeedreamUrl'
    : 'imgFluxUrl';
  const tokenKey = isNanoBananaPro ? 'imgNanoBananaProToken'
    : isNanoBanana ? 'imgNanoBananaToken'
    : isGptImage2 ? 'imgGptImage2Token'
    : isGptImage1 ? 'imgGptImageToken'
    : isQwenImage2 ? 'imgQwenImageToken'
    : isSeedream ? 'imgSeedreamToken'
    : 'imgFluxToken';

  const baseUrl = await globalConfig.getConfigs([urlKey]);
  const authorization = await globalConfig.getConfigs([tokenKey]);
  if (!baseUrl) throw new HttpException(`未配置模型接口地址(${urlKey})`, HttpStatus.BAD_REQUEST);
  if (!authorization) throw new HttpException(`未配置模型 Token(${tokenKey})`, HttpStatus.BAD_REQUEST);

  const url = `${String(baseUrl).replace(/\/$/, '')}/v1/images/${isGptImage26 && (images?.length || params.imageReferences?.length) ? 'edits' : 'generations'}`;

  // Preserve the JSON image-reference schema, data URLs and file IDs for GPT Image 2.6.
  // Unlike the legacy adapters, invalid references must fail rather than silently turn an edit into generation.
  if (isGptImage26) {
    return {
      url,
      headers: { Authorization: `Bearer ${String(authorization).trim().replace(/^Bearer\s+/i, '')}` },
      body: buildGptImage26Body(modelName, { ...params, image: images, images: params.imageReferences }),
      meta: { isQwenImage2, isGptImage2, isGptImage1, isNanoBanana, isNanoBananaPro, isSeedream, isFlux },
    };
  }

  if (isSeedream55Model) assertSeedream55Request(params);

  // 5.5 同时支持 Data URL；公网 URL 仍使用既有加速与回退逻辑。
  let imageArray: string[] = [];
  if (images && images.length) {
    const aliOssAcceleratedDomain = await globalConfig.getConfigs(['aliOssAcceleratedDomain']);
    const validImages = images.filter((u: any) => typeof u === 'string' && (
      /^https?:\/\//.test(u) || (isSeedream55Model && /^data:image\/[a-z0-9.+-]+;base64,/.test(u))
      || (isDolaSeedream5 && /^data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+$/.test(u))
    ));
    imageArray = await Promise.all(validImages.map((u) =>
      rewriteReferenceImageUrlForModelWithFallback(
        u,
        aliOssAcceleratedDomain as string,
        !!params.verifyAcceleratedImages,
        params.verifyAcceleratedImageTimeoutMs ?? 1000,
      ),
    ));
  }
  if (isDolaSeedream5 && ((params.layerDecomposition && !imageArray.length) || (params.background === 'transparent' && imageArray.length !== 1))) {
    throw new HttpException('图层拆分和透明背景需要可访问的图片 URL 或 Base64 Data URL', HttpStatus.BAD_REQUEST);
  }

  let body: any;
  if (isSeedream55Model) {
    body = {
      model: modelName, prompt,
      size: resolveSeedream55Size(size, scale),
      output_format: params.outputFormat || 'png',
      background: params.background || 'auto',
      response_format: 'url',
      watermark: false,
    };
    if (imageArray.length) body.image = imageArray;
  } else if (isCatalogRequest || isNanoBanana21 || isDolaSeedream5) {
    body = { model: modelName, prompt };
    if (imageArray.length) body.image = imageArray;
    if (isDolaSeedream5) {
      body.size = params.layerDecomposition ? size || 'auto' : dolaSeedream5Size(size, scale);
      body.n = 1;
      if (typeof params.layerDecomposition === 'boolean') body.layer_decomposition = params.layerDecomposition;
      if (params.background) body.background = params.background;
      if (params.optimizePromptMode) body.optimize_prompt_options = { mode: params.optimizePromptMode };
      if (typeof params.watermark === 'boolean') body.watermark = params.watermark;
    } else if (isGptImage25) {
      // GPT image uses native output controls; catalog resolution labels are not pixel sizes.
      if (scale && scale !== 'auto') body.prompt = `${prompt} --ar ${scale}`;
    } else {
      if (scale && scale !== 'auto') body.aspect_ratio = scale;
      if (size || isNanoBanana21) body.resolution = size || '1K';
    }
    if (params.outputFormat) body.output_format = params.outputFormat;
    else if (params.background === 'transparent') body.output_format = 'png';
    if (params.quality) body.quality = params.quality;
    if (!isGptImage25) {
      if (params.width) body.width = params.width;
      if (params.height) body.height = params.height;
      if (typeof params.seed === 'number') body.seed = params.seed;
      if (params.negativePrompt) body.negative_prompt = params.negativePrompt;
      if (typeof params.promptExpansion === 'boolean') body.prompt_expansion = params.promptExpansion;
      if (typeof params.thinkingMode === 'boolean') body.thinking_mode = params.thinkingMode;
      if (typeof params.webSearch === 'boolean') body.web_search = params.webSearch;
      if (typeof params.imageSearch === 'boolean') body.image_search = params.imageSearch;
      body.response_format = 'url';
    }
  } else {
    // OpenAI 兼容
    const realModel = isNanoBananaPro ? 'nano-banana-2'
      : isNanoBanana ? 'gemini-3.1-flash-image-preview'
      : modelName;
    body = { prompt, model: realModel };
    if (isNanoBananaPro || isNanoBanana) {
      // nano-banana 要求 size 是 '2K'/'4K' 这类质量标识，不接受像素尺寸；aspect_ratio 仅在显式传入时附带
      if (scale) body.aspect_ratio = scale;
      // 若调用方明确传入 '2K' 等标识则用，否则默认 '2K'；若传入像素格式（含 'x'）则降级为默认 '2K' 避免上游报错
      body.size = (size && !/x/i.test(size)) ? size : '2K';
    } else if (isGptImage2) {
      // gpt-image-2: 不传 size/aspect_ratio，比例由前端拼入 prompt；强制返回 url
      if (!isGptImage25) body.response_format = 'url';
    } else if (isSeedream) {
      let targetSize = size || null;
      if (targetSize && targetSize.includes('x')) {
        const parts = targetSize.split('x');
        const w = parseInt(parts[0], 10);
        const h = parseInt(parts[1], 10);
        if (!isNaN(w) && !isNaN(h)) {
          const currentPixels = w * h;
          const minPixels = 3686400; // doubao-seedream 最小像素
          if (currentPixels > 0 && currentPixels < minPixels) {
            const ratio = Math.sqrt(minPixels / currentPixels);
            const newW = Math.ceil(w * ratio);
            const newH = Math.ceil(h * ratio);
            targetSize = `${newW + (newW % 2)}x${newH + (newH % 2)}`;
          }
        }
      }
      if (targetSize) body.size = targetSize;
      if (scale) body.aspect_ratio = scale;
      if (ver.includes('seedream-5-0')) body.watermark = false;
    } else {
      // Flux Kontext / gpt-image-1 等：仅在显式传入时附带 size
      if (size || scale) body.size = size || scale;
    }

    if (imageArray.length) {
      body.image = imageArray;
    }
  }

  return {
    url,
    headers: { Authorization: authorization as string },
    body,
    meta: {
      isQwenImage2,
      isGptImage2,
      isGptImage1,
      isNanoBanana,
      isNanoBananaPro,
      isSeedream,
      isFlux,
    },
  };
}

/**
 * 执行图编辑请求（带重试 + keepAlive: false + 阶梯超时）。
 * 完全等价于 midjourney.service.ts:sendDrawCommand 的网络层（行 740-761）。
 * 返回 axios.data。
 */
export async function executeImageEditRequest(
  url: string,
  body: any,
  headers: Record<string, string>,
  modelName: string,
  options?: ExecuteImageEditRequestOptions,
): Promise<any> {
  const maxRetries = options?.maxRetries ?? 2;
  const firstAxios = options?.firstAxiosTimeoutMs ?? 300000;
  const firstHard = options?.firstHardTimeoutMs ?? 360000;
  const retryAxios = options?.retryAxiosTimeoutMs ?? 60000;
  const retryHard = options?.retryHardTimeoutMs ?? 75000;
  const tag = options?.logTag || 'executeImageEditRequest';

  let res: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    let streamStarted = false;
    try {
      // 每次新建 agent，避免复用损坏的 TLS session
      const agent = new https.Agent({ keepAlive: false });
      const axiosTimeout = attempt === 0 ? firstAxios : retryAxios;
      const hardTimeout = attempt === 0 ? firstHard : retryHard;
      res = await withTimeout(
        (async () => {
          const response = await axios.post(url, body, {
            headers, timeout: axiosTimeout, httpsAgent: agent, signal: controller.signal,
            ...(isGptImage26Model(modelName) && body.stream ? { responseType: 'stream' as const } : {}),
          });
          if (isGptImage26Model(modelName) && body.stream) {
            streamStarted = true;
            response.data = await consumeGptImage26Stream(response.data);
          }
          return response;
        })(),
        hardTimeout,
        `图片生成超时，请稍后重试（模型: ${modelName}，已等待 ${attempt === 0 ? Math.round(firstHard / 60000) : Math.round(retryHard / 60000)}分钟）`,
      );
      break;
    } catch (e: any) {
      controller.abort();
      if (streamStarted || !isRetryableNetworkError(e) || attempt === maxRetries) throw e;
      const backoff = attempt === 0 ? 2000 : 4000;
      imageEditLogger.warn('retrying', {
        tag,
        model: modelName,
        attempt: attempt + 1,
        backoffMs: backoff,
        reason: e?.message || e,
      });
      await new Promise((r) => setTimeout(r, backoff));
    }
  }

  // 安全日志：截断 b64_json 防止爆屏
  try {
    const safeData = JSON.parse(JSON.stringify(res.data ?? {}));
    if (Array.isArray(safeData?.data)) {
      safeData.data = safeData.data.map((item: any) => {
        if (item?.b64_json && typeof item.b64_json === 'string') {
          return { ...item, b64_json: `[TRUNCATED, total ${item.b64_json.length} chars] ${item.b64_json.substring(0, 100)}...` };
        }
        return item;
      });
    }
    imageEditLogger.debug('provider_response', { tag, model: modelName, raw: safeData });
  } catch (logErr: any) {
    imageEditLogger.debug('provider_response_log_failed', { tag, model: modelName, reason: logErr?.message });
  }

  return res.data;
}

/**
 * 从图编辑模型响应中提取图片 URL（含 b64_json → 当前存储上传）。
 *
 * 返回 ImageEditResult：
 *  - url：必有，最终图 URL
 *  - b64Buffer / b64Filename / b64FileType：仅当响应是 b64_json 时存在，
 *    midjourney 可据此走"直接写 DB"快捷路径，pic-wish 直接拿 url 即可。
 */
export async function extractImageResult(
  respData: any,
  modelName: string,
  options?: ExtractImageResultOptions,
): Promise<ImageEditResult> {
  const item = respData?.data?.[0];
  if (item?.url) return { url: String(item.url) };

  // b64_json fallback
  if (item?.b64_json) {
    if (!options?.uploadService) {
      throw new HttpException('上游返回 b64_json 但未注入 UploadService，无法保存图片', HttpStatus.INTERNAL_SERVER_ERROR);
    }
    const buffer = Buffer.from(item.b64_json, 'base64');
    const { extension, fileType, contentType } = detectImageOutputFormat(buffer);
    const filename = generateRandomFileName(extension);
    const dir = options.uploadDir || 'aigc';
    const { url: storedUrl } = await options.uploadService.uploadBufferByConfiguredStorage({
      filename,
      buffer,
      dir,
      contentType,
    });
    return { url: storedUrl, b64Buffer: buffer, b64Filename: filename, b64FileType: fileType };
  }

  throw new HttpException(
    `图编辑模型响应格式异常，无法获取图片。data: ${JSON.stringify(respData?.data)}`,
    HttpStatus.BAD_REQUEST,
  );
}
