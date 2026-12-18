import { HttpException, HttpStatus } from '@nestjs/common';
import { isIP } from 'net';

export type NewApiProxySite = {
  name: string;
  origin: string;
  authorizationCode: string;
};

export function normalizeProxySiteOrigin(input: unknown): string {
  try {
    const url = new URL(String(input || '').trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return '';
    return url.origin;
  } catch {
    return '';
  }
}

export function proxySiteOriginsMatch(configuredOriginInput: unknown, requestedOriginInput: unknown): boolean {
  const configuredOrigin = normalizeProxySiteOrigin(configuredOriginInput);
  const requestedOrigin = normalizeProxySiteOrigin(requestedOriginInput);
  if (!configuredOrigin || !requestedOrigin) return false;
  if (configuredOrigin === requestedOrigin) return true;

  const configuredUrl = new URL(configuredOrigin);
  const hostname = configuredUrl.hostname;
  const baseHostname = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
  if (!baseHostname.includes('.') || isIP(baseHostname)) return false;

  configuredUrl.hostname = hostname.startsWith('www.') ? baseHostname : `www.${hostname}`;
  return configuredUrl.origin === requestedOrigin;
}

export function parseNewApiProxySites(raw: unknown): NewApiProxySite[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new HttpException('newApiProxySites 配置不是有效 JSON', HttpStatus.BAD_REQUEST);
  }
  if (!Array.isArray(parsed)) throw new HttpException('newApiProxySites 配置必须是数组', HttpStatus.BAD_REQUEST);

  const seen = new Set<string>();
  return parsed.map((value, index) => {
    const record = value as Record<string, unknown>;
    const origin = normalizeProxySiteOrigin(record?.origin);
    const authorizationCode = String(record?.authorizationCode || '').trim();
    if (!origin || !authorizationCode) {
      throw new HttpException(`newApiProxySites 第 ${index + 1} 项缺少有效域名或授权码`, HttpStatus.BAD_REQUEST);
    }
    if (seen.has(origin)) throw new HttpException(`newApiProxySites 存在重复域名 ${origin}`, HttpStatus.BAD_REQUEST);
    seen.add(origin);
    return { name: String(record?.name || origin).trim(), origin, authorizationCode };
  });
}
