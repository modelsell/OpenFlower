import type { Request } from 'express';
import { isIP } from 'net';

function normalizeIp(value: unknown): string {
  if (typeof value !== 'string' || value.includes('%')) return '';
  const family = isIP(value);
  if (family === 4) return value;
  if (family !== 6) return '';

  const address = new URL(`http://[${value}]`).hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(address);
  if (!mapped) return address;

  const high = parseInt(mapped[1], 16);
  const low = parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

export function getClientIp(request: Request): string {
  const peer = normalizeIp(request?.socket?.remoteAddress);
  if (peer !== '127.0.0.1' && peer !== '::1') return peer;
  return normalizeIp(request.headers?.['x-openflower-client-ip']) || peer;
}
