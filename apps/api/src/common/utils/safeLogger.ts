import { HttpException, Logger } from '@nestjs/common';

const DEFAULT_MAX_FIELD_LENGTH = 1200;
const SENSITIVE_KEY_RE = /token|authorization|api[-_]?key|secret|password|cookie|signature/i;
const URL_QUERY_RE = /^https?:\/\/[^?\s]+?\?.+/i;

export interface ExtractedErrorInfo {
  message: string;
  code?: string | number;
  httpStatus?: number;
  responseData?: any;
  stack?: string;
}

export interface SafeLogger {
  log: (event: string, fields?: Record<string, any> | string) => void;
  debug: (event: string, fields?: Record<string, any> | string) => void;
  warn: (event: string, fields?: Record<string, any> | string) => void;
  error: (event: string, err?: any, fields?: Record<string, any>) => void;
}

export function isSafeLoggerDebugEnabled() {
  const verbose = String(process.env.LOG_VERBOSE || '').trim().toLowerCase();
  const level = String(process.env.LOG_LEVEL || '').trim().toLowerCase();
  return verbose === 'true' || level === 'debug';
}

export function truncateForLog(value: string, maxLength = DEFAULT_MAX_FIELD_LENGTH): string {
  const text = String(value || '');
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...<truncated ${text.length - maxLength} chars>`;
}

function maskUrlQuery(value: string): string {
  if (!URL_QUERY_RE.test(value)) return value;
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}?[REDACTED_QUERY]`;
  } catch {
    return value.replace(/\?.*$/, '?[REDACTED_QUERY]');
  }
}

export function maskSensitive<T = any>(value: T): T {
  if (value == null) return value;
  if (typeof value === 'string') return maskUrlQuery(value) as T;
  if (typeof value !== 'object') return value;
  if (value instanceof Error) return value as T;
  if (Array.isArray(value)) return value.map((item) => maskSensitive(item)) as T;

  const out: Record<string, any> = {};
  for (const [key, child] of Object.entries(value as Record<string, any>)) {
    out[key] = SENSITIVE_KEY_RE.test(key) ? '[REDACTED]' : maskSensitive(child);
  }
  return out as T;
}

function stableStringify(value: any): string {
  try {
    return JSON.stringify(maskSensitive(value));
  } catch {
    return '"[unserializable]"';
  }
}

function quoteIfNeeded(value: string): string {
  if (value === '') return '""';
  if (/[\s="]/.test(value)) return JSON.stringify(value);
  return value;
}

function formatValue(value: any): string {
  if (value == null) return String(value);
  if (typeof value === 'string') return quoteIfNeeded(truncateForLog(maskUrlQuery(value)));
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return truncateForLog(stableStringify(value));
}

function formatFields(fields?: Record<string, any> | string): string {
  if (!fields || typeof fields !== 'object') return '';
  return Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${SENSITIVE_KEY_RE.test(key) ? '[REDACTED]' : formatValue(value)}`)
    .join(' ');
}

function responseMessage(data: any): string {
  if (!data) return '';
  if (typeof data === 'string') {
    const trimmed = data.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return responseMessage(JSON.parse(trimmed)) || trimmed;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (typeof data !== 'object') return String(data);
  return String(data?.error?.message || data?.message || data?.msg || data?.error || '');
}

function responseCode(data: any): string | number | undefined {
  if (!data || typeof data !== 'object') return undefined;
  return data?.code || data?.error_code || data?.errorCode || data?.error?.code;
}

export function extractErrorInfo(err: any): ExtractedErrorInfo {
  let responseData: any;
  let httpStatus: number | undefined;
  try {
    if (err instanceof HttpException) {
      responseData = err.getResponse();
      httpStatus = err.getStatus();
    }
  } catch {}
  if (responseData == null) responseData = err?.response?.data;
  if (!httpStatus) httpStatus = err?.response?.status || err?.status || err?.statusCode;

  const message = responseMessage(responseData) || String(err?.message || err || '');
  const code = responseCode(responseData) || err?.code;

  return {
    message,
    code,
    httpStatus,
    responseData,
    stack: err instanceof Error ? err.stack : undefined,
  };
}

function buildMessage(event: string, fields?: Record<string, any> | string) {
  event = truncateForLog(maskUrlQuery(event), DEFAULT_MAX_FIELD_LENGTH);
  const suffix = formatFields(fields);
  return suffix ? `${event} ${suffix}` : event;
}

export function createSafeLogger(context: string): SafeLogger {
  return {
    log(event, fields) {
      Logger.log(buildMessage(event, fields), context);
    },
    debug(event, fields) {
      if (!isSafeLoggerDebugEnabled()) return;
      Logger.debug(buildMessage(event, fields), context);
    },
    warn(event, fields) {
      Logger.warn(buildMessage(event, fields), context);
    },
    error(event, err, fields) {
      const info = extractErrorInfo(err);
      const merged = {
        ...fields,
        reason: fields?.reason || info.message || undefined,
        code: fields?.code || info.code,
        httpStatus: fields?.httpStatus || info.httpStatus,
        raw: fields?.raw || info.responseData,
      };
      Logger.error(buildMessage(event, merged), info.stack, context);
    },
  };
}
