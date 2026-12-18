import { Injectable } from '@nestjs/common';
import { RedisCacheService } from '../redisCache/redisCache.service';

@Injectable()
export class CanvasRedisSync {
  constructor(private readonly redis: RedisCacheService) {}
  private stateKey(room: string) {
    return `key:canvas:${room}:state`;
  }
  private versionKey(room: string) {
    return `key:canvas:${room}:version`;
  }
  private snapshotV2Key(room: string) {
    return `key:canvas:${room}:snapshot:v2`;
  }
  private quarantineKey(room: string, timestamp: number) {
    return `key:canvas:${room}:quarantine:${timestamp}`;
  }
  private quarantineIndexKey(room: string) {
    return `list:canvas:${room}:quarantine`;
  }
  private quarantineConsumedKey(room: string) {
    return `set:canvas:${room}:quarantine:consumed`;
  }
  private streamKey(room: string) {
    return `stream:canvas:${room}:updates`;
  }
  private metaKey(room: string) {
    return `hash:canvas:${room}:meta`;
  }

  async setState(room: string, state_b64: string, ttlSec = 0) {
    const c = this.redis.getClient();
    const key = this.stateKey(room);
    await this.redis.wishSet(key, state_b64, ttlSec);
    try {
      const vkey = this.versionKey(room);
      try {
        await c.incr(vkey);
      } catch {}
      if (ttlSec > 0) {
        try {
          await c.expire(vkey, ttlSec);
        } catch {}
      }
    } catch {}
    try {
      await c.sAdd('set:canvas:rooms', room);
    } catch {}
  }

  async setSnapshotV2(room: string, state_b64: string, ttlSec = 0) {
    const c = this.redis.getClient();
    const key = this.snapshotV2Key(room);
    await this.redis.wishSet(key, state_b64, ttlSec);
    try {
      await c.sAdd('set:canvas:rooms', room);
    } catch {}
  }

  async getSnapshotV2(room: string) {
    const key = this.snapshotV2Key(room);
    const val = await this.redis.wishGet<string>(key);
    return val || null;
  }

  async setQuarantineSnapshot(room: string, stateB64: string, meta: Record<string, any> = {}, ttlSec = 604800) {
    const c = this.redis.getClient();
    const ts = Date.now();
    const key = this.quarantineKey(room, ts);
    const indexKey = this.quarantineIndexKey(room);
    const entry = JSON.stringify({ key, ts, meta: meta || {} });
    await this.redis.wishSet(key, stateB64, ttlSec);
    try {
      await (c as any).lPush(indexKey, entry);
      await (c as any).lTrim(indexKey, 0, 19);
      if (ttlSec > 0) await (c as any).expire(indexKey, ttlSec);
    } catch {}
    try {
      await c.sAdd('set:canvas:rooms', room);
    } catch {}
    return { key, ts, meta };
  }

  async listQuarantineSnapshots(room: string, limit = 20) {
    const c = this.redis.getClient();
    const indexKey = this.quarantineIndexKey(room);
    const safeLimit = Math.max(1, Math.min(20, Number(limit || 20)));
    try {
      const [rows, consumedRows] = await Promise.all([
        (c as any).lRange(indexKey, 0, safeLimit - 1),
        (c as any).sMembers(this.quarantineConsumedKey(room)).catch(() => []),
      ]);
      const consumedIds = new Set((Array.isArray(consumedRows) ? consumedRows : []).map((id: any) => String(id || '')));
      const entries: Array<{ key: string; ts: number; meta: any; stateB64: string | null; consumed: boolean }> = [];
      for (const row of Array.isArray(rows) ? rows : []) {
        try {
          const parsed = JSON.parse(String(row || '{}'));
          const key = String(parsed?.key || '');
          if (!key) continue;
          const ts = Number(parsed?.ts || 0);
          const stateB64 = await this.redis.wishGet<string>(key);
          entries.push({ key, ts, meta: parsed?.meta || {}, stateB64: stateB64 || null, consumed: consumedIds.has(String(ts)) || consumedIds.has(key) });
        } catch {}
      }
      return entries;
    } catch {
      return [];
    }
  }

  async markQuarantineSnapshotConsumed(room: string, quarantineId: string | number, ttlSec = 604800) {
    const wanted = String(quarantineId || '').trim();
    if (!wanted) return;
    const c = this.redis.getClient();
    try {
      await (c as any).sAdd(this.quarantineConsumedKey(room), wanted);
      if (ttlSec > 0) await (c as any).expire(this.quarantineConsumedKey(room), ttlSec);
    } catch {}
  }

  async getQuarantineSnapshot(room: string, quarantineId: string | number) {
    const wanted = String(quarantineId || '').trim();
    if (!wanted) return null;
    const rows = await this.listQuarantineSnapshots(room, 20);
    return (
      rows.find((row) => String(row.ts || '') === wanted || String(row.key || '').endsWith(`:${wanted}`) || String(row.key || '') === wanted) || null
    );
  }

  async getLatestState(room: string) {
    const key = this.stateKey(room);
    const val = await this.redis.wishGet<string>(key);
    return val || null;
  }

  async getVersion(room: string) {
    try {
      const c = this.redis.getClient();
      const v = await c.get(this.versionKey(room));
      return v ? Number(v) : 0;
    } catch {
      return 0;
    }
  }

  async listRooms() {
    const c = this.redis.getClient();
    try {
      const arr = await c.sMembers('set:canvas:rooms');
      return arr || [];
    } catch {
      return [];
    }
  }

  async appendUpdate(room: string, b64: string, cid?: string) {
    const c = this.redis.getClient();
    const key = this.streamKey(room);
    let id = '';
    try {
      id = await (c as any).xAdd(key, '*', { b64, ts: String(Date.now()), cid: String(cid || '') });
    } catch {}
    try {
      await (c as any).incr(this.versionKey(room));
    } catch {}
    try {
      await c.sAdd('set:canvas:rooms', room);
    } catch {}
    return id;
  }

  async rangeUpdates(room: string, fromId: string) {
    const c = this.redis.getClient();
    const key = this.streamKey(room);
    try {
      const arr = await (c as any).xRange(key, fromId || '0-0', '+');
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  async trimUpdates(room: string, approxMax = 10000) {
    const c = this.redis.getClient();
    const key = this.streamKey(room);
    try {
      await (c as any).xTrim(key, { strategy: 'MAXLEN', strategyModifier: '~', threshold: approxMax });
    } catch {}
  }

  async clearUpdates(room: string) {
    const c = this.redis.getClient();
    try {
      await c.del(this.streamKey(room));
    } catch {}
  }

  async getMeta(room: string) {
    const c = this.redis.getClient();
    try {
      const obj = await c.hGetAll(this.metaKey(room));
      return {
        version: Number(obj?.version || 0),
        last_stream_id: String(obj?.last_stream_id || ''),
        updated_at: Number(obj?.updated_at || 0),
      };
    } catch {
      return { version: 0, last_stream_id: '', updated_at: 0 };
    }
  }

  async setMeta(room: string, meta: Partial<{ version: number; last_stream_id: string; updated_at: number }>) {
    const c = this.redis.getClient();
    const payload: Record<string, string> = {};
    if (meta.version !== undefined) payload.version = String(meta.version);
    if (meta.last_stream_id !== undefined) payload.last_stream_id = String(meta.last_stream_id);
    if (meta.updated_at !== undefined) payload.updated_at = String(meta.updated_at);
    try {
      if (Object.keys(payload).length) {
        await c.hSet(this.metaKey(room), payload);
      }
    } catch {}
    try {
      await c.sAdd('set:canvas:rooms', room);
    } catch {}
  }

  async clearRoom(room: string) {
    const c = this.redis.getClient();
    try {
      await Promise.all([
        c.del(this.stateKey(room)),
        c.del(this.versionKey(room)),
        this.clearUpdates(room),
        c.del(this.metaKey(room)),
      ]);
    } catch {}
  }
}
