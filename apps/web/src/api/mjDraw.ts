import type { GptImage26Options, GptImage26Reference } from '@/views/image/gptImage26Options'
import { get, post } from "@/utils/request";

/* mj draw */
export function fetchMjDtawAPI<T>(data: { prompt: string }): Promise<T> {
  return post<T>({
    url: "/mj/draw",
    data,
  });
}

/* mj upscale Img */
export function fetchUpscaleSingleImgAPI<T>(data: {
  message_id: string;
  orderId: number;
}): Promise<T> {
  return post<T>({
    url: "/mj/upscaleSingleImg",
    data,
  });
}

/* mj variation img */
export function fetchVariationSingleImgAPI<T>(data: {
  message_id: string;
  orderId: number;
}): Promise<T> {
  return post<T>({
    url: "/mj/variationSingleImg",
    data,
  });
}

/* mj fanyi */
export function fetchTranslateAPI<T>(data: { text: string,toLanguage:string }): Promise<T> {
  return post<T>({
    url: "/chatgpt/chat-fanyi",
    data:{text:data.text,toLanguage:'英语'},
  });
}

/* 提交一个绘画任务 */
export function fetchDrawTaskAPI<T>(data: Partial<Omit<GptImage26Options, 'outputFormat' | 'quality'>> & {
  prompt?: string;
  imgUrl?: string;
  extraParam?: string;
  version?: string;
  drawId?: number;
  action?: number;
  orderId?: number;
  type?: Tp.speedType;
  scale?: string;
  mode?: string;
  chinese_prompt: string;
  model ?: string;
  size?: string;
  image?: string[];
  canvasId?: string;
  canvasNodeId?: string;
  catalogModel?: string;
  aspectRatio?: string;
  resolution?: string;
  outputFormat?: string;
  layerDecomposition?: boolean;
  background?: 'auto' | 'opaque' | 'transparent';
  images?: GptImage26Reference[];
  safetyIdentifier?: string;
  user?: string;
  optimizePromptMode?: 'standard' | 'fast';
  watermark?: boolean;
  quality?: string;
  width?: number;
  height?: number;
  seed?: number;
  negativePrompt?: string;
  promptExpansion?: boolean;
  thinkingMode?: boolean;
  webSearch?: boolean;
  imageSearch?: boolean;
}): Promise<T> {
  return post<T>({
    url: "/queue/addMjDrawQueue",
    data,
  });
}

/* 代理图片 */
export function fetchProxyImgAPI<T>(data: { url: string }): Promise<T> {
  return get<T>({
    url: "/midjourney/proxy",
    data,
    headers: {
      responseType: "arraybuffer",
    },
  });
}

/* 查询单任务进度 */
export function fetchTaskProgressAPI<T>(message_id: string): Promise<T> {
  return get<T>({
    url: `/midjourney/task/${message_id}/fetch`,
  });
}
