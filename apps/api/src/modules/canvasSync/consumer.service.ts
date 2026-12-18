import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as Y from 'yjs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CanvasRedisSync } from './redisStreams';
import { CanvasEntity } from '../canvas/canvas.entity';
import { CanvasSnapshotEntity } from '../canvas/canvasSnapshot.entity';
import { encodeCanvasSnapshotBytes } from '../canvas/snapshotCompression';
import { createSafeLogger } from '@/common/utils/safeLogger';

const canvasRedisLogger = createSafeLogger('CanvasRedisConsumer');

@Injectable()
export class CanvasRedisConsumer implements OnModuleInit {
  private readonly logger = new Logger('CanvasRedisConsumer');

  constructor(
    private readonly redisSync: CanvasRedisSync,
    @InjectRepository(CanvasEntity) private readonly canvasRepo: Repository<CanvasEntity>,
    @InjectRepository(CanvasSnapshotEntity) private readonly snapshotRepo: Repository<CanvasSnapshotEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit() {
    const useRedis = String(process.env.CANVAS_SYNC_USE_REDIS || '').toLowerCase() === 'true';
    if (!useRedis) return;
    setInterval(() => {
      this.syncOnce().catch(() => {});
    }, 60000);
  }

  async syncOnce() {
    const startedAt = Date.now();
    const rooms = await this.redisSync.listRooms();
    let processedRooms = 0;
    let skippedNoUpdates = 0;
    let mysqlWrites = 0;
    for (const room of rooms) {
      const roomStartedAt = Date.now();
      let updatesCount = 0;
      let roomMysqlWrites = 0;
      let mysqlMs = 0;
      try {
        const meta = await this.redisSync.getMeta(room);
        const fromId = meta?.last_stream_id || '0-0';
        const arr = await this.redisSync.rangeUpdates(room, fromId);
        const updates = (Array.isArray(arr) ? arr : [])
          .map((it: any) => this.parseStreamUpdate(it))
          .filter((it): it is { id: string; b64: string } => Boolean(it && isStreamIdAfter(it.id, fromId)));
        updatesCount = updates.length;
        if (!updates.length) {
          skippedNoUpdates++;
          continue;
        }

        const b64v2 = await this.redisSync.getSnapshotV2(room);
        const b64v1 = !b64v2 ? await this.redisSync.getLatestState(room) : null;
        const b64 = b64v2 || b64v1;
        if (!b64) continue;
        const doc = new Y.Doc();
        try {
          Y.applyUpdate(doc, new Uint8Array(Buffer.from(b64, 'base64')));
        } catch {}
        let lastId = '';
        let appliedUpdates = 0;
        for (const update of updates) {
          try {
            Y.applyUpdate(doc, new Uint8Array(Buffer.from(update.b64, 'base64')));
            lastId = update.id;
            appliedUpdates++;
          } catch {}
        }
        if (!appliedUpdates) {
          skippedNoUpdates++;
          continue;
        }
        let committed = false;
        try {
          const mysqlStartedAt = Date.now();
          const runner = this.dataSource.createQueryRunner();
          await runner.connect();
          await runner.startTransaction();
          try {
            const encState = await encodeCanvasSnapshotBytes(Y.encodeStateAsUpdate(doc));
            const encVec = await encodeCanvasSnapshotBytes(Y.encodeStateVector(doc));
            await runner.manager.insert(CanvasSnapshotEntity, {
              canvasId: room,
              state: encState.data,
              stateEncoding: encState.encoding,
              stateVector: encVec.data,
              stateVectorEncoding: encVec.encoding,
            } as any);
            roomMysqlWrites++;

            // Trim snapshots for this canvas to prevent DB growth when CANVAS_SYNC_USE_REDIS=true
            try {
              const keepRaw = Number(process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS || 10);
              const keep = Math.max(1, Math.min(1000, isFinite(keepRaw) ? keepRaw : 10));
              await runner.manager.query(
                `DELETE FROM \`canvas_snapshots\`
                 WHERE \`canvasId\` = ?
                   AND \`id\` NOT IN (
                     SELECT id FROM (
                       SELECT id FROM \`canvas_snapshots\`
                       WHERE \`canvasId\` = ?
                       ORDER BY \`createdAt\` DESC, \`id\` DESC
                       LIMIT ${keep}
                    ) t
                   )`,
                [room, room],
              );
              roomMysqlWrites++;
            } catch {}

            const yNodes = doc.getMap<any>('nodes');
            const yEdges = doc.getMap<any>('edges');
            const nodes: any[] = [];
            const edges: any[] = [];
            yNodes.forEach((v: any, k: string) => {
              nodes.push({ id: k, ...(v || {}) });
            });
            yEdges.forEach((v: any, k: string) => {
              edges.push({ id: k, ...(v || {}) });
            });
            const content = JSON.stringify({ nodes, edges });
            const one = await runner.manager.findOne(CanvasEntity, { where: { canvasId: room } as any });
            if (one) {
              (one as any).content = content;
              (one as any).version = Number((one as any).version || 1) + 1;
              await runner.manager.save(CanvasEntity, one as any);
              roomMysqlWrites++;
            }
            await runner.commitTransaction();
            committed = true;
          } catch {
            try {
              await runner.rollbackTransaction();
            } catch {}
          } finally {
            try {
              await runner.release();
            } catch {}
          }
          mysqlMs = Date.now() - mysqlStartedAt;
        } catch {}
        if (!committed) continue;
        processedRooms++;
        mysqlWrites += roomMysqlWrites;
        try {
          await this.redisSync.setSnapshotV2(room, Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64'));
        } catch {}
        try {
          await this.redisSync.setMeta(room, { updated_at: Date.now(), last_stream_id: lastId });
        } catch {}
        try {
          await this.redisSync.trimUpdates(room);
        } catch {}
      } catch {
      } finally {
        const totalMs = Date.now() - roomStartedAt;
        if (totalMs > 300) {
          this.logger.warn(
            `canvas_redis_consumer_room_slow room=${room} updatesCount=${updatesCount} mysqlMs=${mysqlMs} mysqlWrites=${roomMysqlWrites} totalMs=${totalMs}`,
          );
        }
      }
    }
    const totalMs = Date.now() - startedAt;
    canvasRedisLogger.debug('sync', { rooms: rooms.length, processedRooms, skippedNoUpdates, mysqlWrites, totalMs });
  }

  private parseStreamUpdate(it: any): { id: string; b64: string } | null {
    const id = String((it && (it.id || (Array.isArray(it) ? it[0] : ''))) || '');
    const rec: any = (it && (it.message || it.value || (Array.isArray(it) ? it[1] : {}))) || {};
    const b64 = String(rec?.b64 || '');
    if (!id || !b64) return null;
    return { id, b64 };
  }
}

function isStreamIdAfter(id: string, afterId: string) {
  const current = parseStreamId(id);
  const after = parseStreamId(afterId || '0-0');
  if (!current || !after) return id !== afterId;
  if (current.ms !== after.ms) return current.ms > after.ms;
  return current.seq > after.seq;
}

function parseStreamId(id: string) {
  const match = String(id || '').match(/^(\d+)-(\d+)$/);
  if (!match) return null;
  return { ms: Number(match[1]), seq: Number(match[2]) };
}
