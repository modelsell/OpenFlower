import { HttpException } from '@nestjs/common';
import axios, { type AxiosRequestConfig } from 'axios';
import { createSafeLogger, extractErrorInfo } from './safeLogger';

const upstreamLogger = createSafeLogger('UpstreamRequest');

export const baseRequest = async <T>(opt: AxiosRequestConfig) => {
  try {
    return (await axios<T>(opt)).data;
  } catch (error) {
    // Provider errors can echo signed URLs, prompts and request credentials.
    upstreamLogger.error('failed', undefined, {
      method: String(opt.method || 'GET').toUpperCase(),
      httpStatus: error?.response?.status,
    });
    const UPSTREAM_BUSY = '哎呀，AI 画师开小差了~\n由于当前使用模型的小伙伴太多，上游服务出现拥堵，您的作品未能成功生成。我们已自动为您全额退还了本次消耗的算力，请您稍后重新尝试。';
    const extracted = extractErrorInfo(error);
    const message = error?.response?.data || extracted.message || UPSTREAM_BUSY;
    throw new HttpException(message, 500);
  }
};

/**
 * 从上游 / HttpException / axios error 中提取最可读的失败文案。
 * 兼容上游 wrapper 结构 { code, message: "<stringified JSON>", data } —— 该结构里
 * 真实错误嵌在 message 字段的 JSON 字符串里：{ error: { message: "..." } }。
 *
 * 提取顺序：
 *   1. HttpException.getResponse() 或 axios error.response.data
 *   2. 若是对象：尝试 .error.message → .message（若 .message 是 JSON 字符串再解一层）
 *   3. 若是字符串：尝试 JSON.parse 后取 .error.message / .message，否则原样返回
 *   4. 取不到时回 ''（调用方决定 fallback）
 */
export function extractUpstreamErrorMessage(error: any): string {
  let payload: any = null;
  try {
    if (typeof error?.getResponse === 'function') payload = error.getResponse();
  } catch {}
  if (payload == null) payload = error?.response?.data;
  if (payload == null) payload = error?.message;

  const fromString = (s: string): string => {
    const trimmed = String(s || '').trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return fromObject(parsed) || trimmed;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  };

  const fromObject = (o: any): string => {
    if (!o || typeof o !== 'object') return '';
    if (o?.error?.message) return String(o.error.message);
    if (typeof o?.message === 'string') return fromString(o.message);
    if (typeof o?.msg === 'string') return fromString(o.msg);
    return '';
  };

  if (typeof payload === 'string') return fromString(payload);
  if (payload && typeof payload === 'object') return fromObject(payload);
  return '';
}
