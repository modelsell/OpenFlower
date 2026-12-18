import { promisify } from 'util';
import { gzip, gunzip } from 'zlib';

export type CanvasSnapshotEncoding = 'none' | 'gzip';

const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

function clampInt(v: any, def: number, min: number, max: number) {
  const n = Number(v);
  if (!isFinite(n)) return def;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function canvasSnapshotEncoding(): CanvasSnapshotEncoding {
  const raw = String(process.env.CANVAS_SNAPSHOT_ENCODING || 'gzip').toLowerCase();
  if (raw === 'none' || raw === 'off' || raw === 'false') return 'none';
  return 'gzip';
}

export function canvasSnapshotCompressionMinBytes() {
  return clampInt(process.env.CANVAS_SNAPSHOT_COMPRESSION_MIN_BYTES, 2048, 0, 50_000_000);
}

export async function encodeCanvasSnapshotBytes(bytes: Uint8Array) {
  const buf = Buffer.from(bytes);
  const enc = canvasSnapshotEncoding();
  const minBytes = canvasSnapshotCompressionMinBytes();
  if (enc === 'none' || buf.length < minBytes) return { data: buf, encoding: 'none' as const };
  try {
    const gz = await gzipAsync(buf, { level: 6 });
    if (gz.length >= buf.length) return { data: buf, encoding: 'none' as const };
    return { data: Buffer.from(gz), encoding: 'gzip' as const };
  } catch {
    return { data: buf, encoding: 'none' as const };
  }
}

export async function decodeCanvasSnapshotBytes(data: Buffer, encoding?: string | null) {
  const enc = String(encoding || 'none').toLowerCase();
  if (!data) return Buffer.from([]);
  if (enc !== 'gzip') return data;
  try {
    const raw = await gunzipAsync(data);
    return Buffer.from(raw);
  } catch {
    return data;
  }
}
