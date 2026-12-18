import { HttpException, HttpStatus } from '@nestjs/common';

export const SEEDREAM_55_MODEL = 'dola-seedream-5-5-261028';
export const isSeedream55 = (model: string) => String(model || '').toLowerCase() === SEEDREAM_55_MODEL;

const PIXEL_MIN = 921600;
const PIXEL_MAX = 4624220;
const RESOLUTION_PIXELS: Record<string, number> = { '1K': 1024 ** 2, '1.5K': 1536 ** 2, '2K': 2048 ** 2 };

function invalid(message: string): never {
  throw new HttpException(`Seedream 5.5：${message}`, HttpStatus.BAD_REQUEST);
}

/** 5.5 只接受 size。将界面的分辨率和比例合成合法像素尺寸，不沿用旧版的最小像素限制。 */
export function resolveSeedream55Size(size?: string | null, aspectRatio?: string | null): string {
  const value = String(size || '2K').trim();
  const pixels = value.match(/^(\d+)x(\d+)$/i);
  if (pixels) {
    const width = Number(pixels[1]);
    const height = Number(pixels[2]);
    if (width * height < PIXEL_MIN || width * height > PIXEL_MAX || width / height < 1 / 16 || width / height > 16) {
      invalid('图片总像素须在 921600–4624220 之间，宽高比须在 1:16–16:1 之间');
    }
    return `${width}x${height}`;
  }
  const totalPixels = RESOLUTION_PIXELS[value.toUpperCase()];
  if (!totalPixels) invalid('分辨率仅支持 1K、1.5K、2K 或合法的宽x高像素尺寸');
  if (!aspectRatio || aspectRatio === 'auto') return value.toUpperCase();
  const ratio = String(aspectRatio).match(/^(\d+):(\d+)$/);
  if (!ratio) invalid('宽高比格式错误');
  const aspect = Number(ratio[1]) / Number(ratio[2]);
  if (!Number.isFinite(aspect) || aspect < 1 / 16 || aspect > 16) invalid('宽高比须在 1:16–16:1 之间');
  const width = Math.round(Math.sqrt(totalPixels * aspect));
  const height = Math.round(Math.sqrt(totalPixels / aspect));
  return resolveSeedream55Size(`${width}x${height}`);
}

export function assertSeedream55Request(params: {
  prompt?: string;
  images?: string[];
  size?: string | null;
  scale?: string | null;
  outputFormat?: string | null;
  background?: string | null;
}) {
  if (!String(params.prompt || '').trim()) invalid('请输入图片描述');
  if ((params.images?.length || 0) > 10) invalid('最多支持 10 张参考图');
  for (const image of params.images || []) {
    if (typeof image !== 'string' || !/^(https?:\/\/|data:image\/[a-z0-9.+-]+;base64,)/.test(image)) {
      invalid('参考图须为 HTTP(S) URL 或 Base64 Data URL');
    }
  }
  if (params.outputFormat && !['png', 'jpeg'].includes(params.outputFormat)) invalid('输出格式仅支持 PNG 或 JPEG');
  if (params.background && !['auto', 'transparent', 'opaque'].includes(params.background)) invalid('不支持的背景选项');
  if (params.background === 'transparent' && params.outputFormat && params.outputFormat !== 'png') invalid('透明背景须使用 PNG');
  resolveSeedream55Size(params.size, params.scale);
}
