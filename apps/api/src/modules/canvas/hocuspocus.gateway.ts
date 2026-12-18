import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import * as Y from 'yjs';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CanvasEntity } from './canvas.entity';
import { CanvasShareMemberEntity } from './canvasShareMember.entity';
import { CanvasSnapshotEntity } from './canvasSnapshot.entity';
import { CanvasSnapshotService } from './canvasSnapshot.service';
import { WebSocketServer } from 'ws';
import { CanvasRedisSync } from '../canvasSync/redisStreams';
import { decodeCanvasSnapshotBytes } from './snapshotCompression';
import { CanvasDocBaseline, buildCanvasDocBaseline, evaluateCanvasDocHealth } from './canvasDocHealth';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { lumaVideoEntity } from '../lumaVideo/entity/lumaVideo.entity';
import { seedanceTaskMetadata } from '../lumaVideo/common/seedanceDraft';
import { SunoEntity } from '../suno/suno.entity';
import { MidjourneyStatusEnum } from '@/common/constants/midjourney.constant';
import { CanvasAuditLogger } from './canvasAuditLogger';
import { CanvasCollabHub } from './collabHub';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { TeamService } from '../team/team.service';
import {
  canAccessCanvasRecord,
  extractCanvasAuthToken,
  extractCanvasAuthUserId,
  verifyCanvasAuthToken,
} from './canvasCollabAuth';
import { collectCanvasPersistOpAcks } from './canvasOpAck';
import {
  canvasDocCounts,
  docFromCanvasEntityContent,
  selectCanvasAuthorityCandidate,
} from './canvasAuthorityState';
import { createSafeLogger } from '@/common/utils/safeLogger';

const hocuspocusLogger = createSafeLogger('HocuspocusGateway');

@Injectable()
export class HocuspocusGateway implements OnModuleInit {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    @InjectRepository(CanvasEntity) private readonly canvasRepo: Repository<CanvasEntity>,
    @InjectRepository(CanvasSnapshotEntity) private readonly snapshotRepo: Repository<CanvasSnapshotEntity>,
    @InjectRepository(MidjourneyEntity) private readonly midjourneyRepo: Repository<MidjourneyEntity>,
    @InjectRepository(lumaVideoEntity) private readonly lumaVideoRepo: Repository<lumaVideoEntity>,
    @InjectRepository(SunoEntity) private readonly sunoRepo: Repository<SunoEntity>,
    private readonly redisSync: CanvasRedisSync,
    private readonly snapshotService: CanvasSnapshotService,
    private readonly teamService: TeamService,
    private readonly sessionCache: RedisCacheService,
    @InjectRepository(CanvasShareMemberEntity) private readonly shareRepo: Repository<CanvasShareMemberEntity>,
  ) {}
  private readonly logger = new Logger('HocuspocusGateway');

  // Maps to track state
  private readonly docs = new Map<string, Y.Doc>();
  private readonly loadingPromises = new Map<string, Promise<Y.Doc>>();
  private readonly listened = new WeakSet<Y.Doc>();
  private readonly dirty = new Map<string, boolean>();
  private readonly stateTimers = new Map<string, any>();
  private readonly loadBaselines = new Map<string, CanvasDocBaseline>();
  private readonly quarantineWrites = new Map<string, Promise<{ quarantine: any; reused: boolean }>>();
  private readonly ackedOpIds = new Set<string>();
  private hocuspocusServer: any = null;

  private clearPendingSave(nameInput: string) {
    const name = String(nameInput || '').trim();
    if (!name) return;
    try {
      const timer = this.stateTimers.get(name);
      if (timer) clearTimeout(timer);
      this.stateTimers.delete(name);
    } catch {}
  }

  private buildQuarantineSignature(decision: any) {
    const details = decision?.details || {};
    const droppedNodeIds = Array.isArray(details.droppedNodeIds)
      ? details.droppedNodeIds.map((id: any) => String(id || '')).filter(Boolean).sort()
      : [];
    return JSON.stringify({
      reason: String(decision?.reason || ''),
      baselineNodeCount: Number(details.baselineNodeCount || 0),
      baselineEdgeCount: Number(details.baselineEdgeCount || 0),
      currentNodeCount: Number(details.currentNodeCount || 0),
      currentEdgeCount: Number(details.currentEdgeCount || 0),
      droppedNodeIds,
      orphanEdgeCount: Number(details.orphanEdgeCount || 0),
    });
  }

  private async getOrCreateQuarantineSnapshot(name: string, stateB64: string, decision: any, signature: string) {
    const dedupeKey = `${name}:${signature}`;
    const pending = this.quarantineWrites.get(dedupeKey);
    if (pending) {
      const result = await pending;
      return { quarantine: result.quarantine, reused: true };
    }

    const write = (async () => {
      const now = Date.now();
      const existing = (await this.redisSync.listQuarantineSnapshots(name, 5)).find((row) => {
        const meta = row?.meta || {};
        return !!row?.stateB64 && !row?.consumed && meta.signature === signature && now - Number(row?.ts || 0) <= 30000;
      });
      if (existing) return { quarantine: existing, reused: true };
      const quarantine = await this.redisSync.setQuarantineSnapshot(name, stateB64, {
        reason: decision.reason,
        severity: decision.severity,
        details: decision.details,
        signature,
        ts: now,
      });
      return { quarantine, reused: false };
    })();

    this.quarantineWrites.set(dedupeKey, write);
    try {
      return await write;
    } finally {
      const current = this.quarantineWrites.get(dedupeKey);
      if (current === write) this.quarantineWrites.delete(dedupeKey);
    }
  }

  replaceLiveDocFromSnapshot(nameInput: string, stateB64: string, reason = 'replace-live-doc') {
    const name = String(nameInput || '').trim();
    if (!name || !stateB64) return false;
    this.clearPendingSave(name);
    const targets = [
      this.docs.get(name),
      this.hocuspocusServer?.documents?.get?.(name),
    ].filter(Boolean) as Y.Doc[];
    const uniqueTargets = Array.from(new Set(targets));
    if (!uniqueTargets.length) return false;

    const source = new Y.Doc();
    try {
      Y.applyUpdate(source, new Uint8Array(Buffer.from(stateB64, 'base64')));
    } catch {
      return false;
    }

    try {
      const sourceNodes = source.getMap<any>('nodes');
      const sourceEdges = source.getMap<any>('edges');
      for (const target of uniqueTargets) {
        const targetNodes = target.getMap<any>('nodes');
        const targetEdges = target.getMap<any>('edges');
        target.transact(() => {
          targetNodes.clear();
          targetEdges.clear();
          sourceNodes.forEach((value: any, key: string) => {
            targetNodes.set(String(key), { ...(value || {}) });
          });
          sourceEdges.forEach((value: any, key: string) => {
            targetEdges.set(String(key), { ...(value || {}) });
          });
        }, 'quarantine-confirm');
        this.captureBaseline(name, target);
      }
      this.dirty.set(name, false);
      CanvasAuditLogger.write('live_doc_replaced', {
        canvasId: name,
        reason,
        nodeCount: sourceNodes.size,
        edgeCount: sourceEdges.size,
        targetCount: uniqueTargets.length,
      });
      return true;
    } catch (e) {
      try {
        this.logger.warn(`replace_live_doc_failed ${name} ${(e as any)?.message}`);
      } catch {}
      return false;
    }
  }

  async restoreLiveDocFromCanonicalSnapshot(nameInput: string, reason = 'restore-live-doc') {
    const name = String(nameInput || '').trim();
    if (!name) return false;
    this.clearPendingSave(name);
    try {
      await this.redisSync.clearUpdates(name);
    } catch {}
    let stateB64 = '';
    try {
      stateB64 = String((await this.redisSync.getSnapshotV2(name)) || '');
    } catch {}
    if (!stateB64) {
      try {
        this.dirty.set(name, false);
      } catch {}
      CanvasAuditLogger.write('live_doc_restore_skipped', {
        canvasId: name,
        reason,
        detail: 'canonical_snapshot_not_found',
      });
      return false;
    }
    return this.replaceLiveDocFromSnapshot(name, stateB64, reason);
  }

  private summarizeDocPositions(doc: Y.Doc, limit = 50) {
    const yNodes = doc.getMap<any>('nodes');
    const positions: any[] = [];
    yNodes.forEach((node: any, id: string) => {
      if (positions.length >= limit) return;
      positions.push({
        id: String(id || ''),
        type: String(node?.type || ''),
        position: node?.position
          ? { x: Number(node.position.x || 0), y: Number(node.position.y || 0) }
          : null,
        style: node?.style
          ? { width: node.style.width ?? null, height: node.style.height ?? null }
          : null,
      });
    });
    return { nodeCount: yNodes.size, positions };
  }

  private parseJsonMaybe(value: any) {
    if (!value) return null;
    if (typeof value === 'object') return value;
    try {
      return JSON.parse(String(value));
    } catch {
      return null;
    }
  }

  private pushUrl(urls: string[], value: any) {
    const url = typeof value === 'string' ? value.trim() : '';
    if (url && /^https?:\/\//i.test(url) && !urls.includes(url)) urls.push(url);
  }

  private collectUrls(value: any, urls: string[] = []) {
    if (!value) return urls;
    if (typeof value === 'string') {
      this.pushUrl(urls, value);
      return urls;
    }
    if (Array.isArray(value)) {
      for (const item of value) this.collectUrls(item, urls);
      return urls;
    }
    if (typeof value === 'object') {
      this.pushUrl(urls, value.url);
      this.pushUrl(urls, value.imageUrl);
      this.pushUrl(urls, value.image_url);
      this.pushUrl(urls, value.cosUrl);
      this.pushUrl(urls, value.originalUrl);
      this.pushUrl(urls, value.videoUrl);
      this.pushUrl(urls, value.video_url);
      this.pushUrl(urls, value.musicUrl);
      this.pushUrl(urls, value.audioUrl);
      this.collectUrls(value.images, urls);
      this.collectUrls(value.imageUrls, urls);
      this.collectUrls(value.imgUrls, urls);
      this.collectUrls(value.musicUrls, urls);
      this.collectUrls(value.data, urls);
      this.collectUrls(value.partnerTaskInfo, urls);
    }
    return urls;
  }

  private buildImageUrls(task: MidjourneyEntity) {
    const urls: string[] = [];
    const messageInfo = this.parseJsonMaybe(task.messageInfo);
    const fileInfo = this.parseJsonMaybe(task.fileInfo);
    const extend = this.parseJsonMaybe(task.extend);
    this.collectUrls(messageInfo, urls);
    if (fileInfo && typeof fileInfo === 'object') {
      if (Array.isArray(fileInfo.images)) {
        for (const image of fileInfo.images) this.collectUrls(image, urls);
      } else {
        this.collectUrls(fileInfo, urls);
      }
    }
    if (!urls.length) this.collectUrls(extend, urls);
    return urls;
  }

  private getDanglingNodeIds(doc: Y.Doc) {
    const yNodes = doc.getMap<any>('nodes');
    const yEdges = doc.getMap<any>('edges');
    const missing = new Set<string>();
    yEdges.forEach((edge: any) => {
      const source = String(edge?.source || '').trim();
      const target = String(edge?.target || '').trim();
      if (source && !yNodes.has(source)) missing.add(source);
      if (target && !yNodes.has(target)) missing.add(target);
    });
    return Array.from(missing);
  }

  private nextRepairPosition(doc: Y.Doc) {
    const yNodes = doc.getMap<any>('nodes');
    let maxX = 0;
    let maxY = 0;
    yNodes.forEach((node: any) => {
      const x = Number(node?.position?.x || 0);
      const y = Number(node?.position?.y || 0);
      if (Number.isFinite(x)) maxX = Math.max(maxX, x);
      if (Number.isFinite(y)) maxY = Math.max(maxY, y);
    });
    return { x: maxX + 320, y: maxY || 0 };
  }

  private async findSnapshotNodes(canvasId: string, ids: string[]) {
    const wanted = new Set((ids || []).map((id) => String(id || '')).filter(Boolean));
    const found = new Map<string, any>();
    if (!wanted.size) return found;
    try {
      const snapshots = await this.snapshotRepo
        .createQueryBuilder('s')
        .where('s.canvasId = :cid', { cid: canvasId })
        .orderBy('s.createdAt', 'DESC')
        .addOrderBy('s.id', 'DESC')
        .take(10)
        .getMany();
      for (const snap of snapshots) {
        if (found.size >= wanted.size) break;
        try {
          const raw = await decodeCanvasSnapshotBytes(snap.state, (snap as any).stateEncoding);
          const doc = new Y.Doc();
          Y.applyUpdate(doc, new Uint8Array(raw));
          const yNodes = doc.getMap<any>('nodes');
          for (const id of wanted) {
            if (found.has(id)) continue;
            const node = yNodes.get(id);
            const type = String(node?.type || '').trim();
            if (!node || !['image', 'video', 'music'].includes(type)) continue;
            found.set(id, { id, ...(node || {}) });
          }
        } catch {}
      }
    } catch {}
    return found;
  }

  private async repairGeneratedOrphanNodes(canvasId: string, doc: Y.Doc, reason: string) {
    const cid = String(canvasId || '').trim();
    if (!cid) return [];
    const yNodes = doc.getMap<any>('nodes');
    const missingIds = this.getDanglingNodeIds(doc).filter((id) => id && !yNodes.has(id));
    if (!missingIds.length) return [];

    const restored: string[] = [];
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const snapshotNodes = await this.findSnapshotNodes(cid, missingIds);
    const [images, videos, music] = await Promise.all([
      this.midjourneyRepo.find({
        where: { canvasId: cid, canvasNodeId: In(missingIds), status: MidjourneyStatusEnum.DRAWED, isDelete: 0 },
        order: { updatedAt: 'DESC' },
        take: 100,
      }),
      this.lumaVideoRepo.find({
        where: { canvasId: cid, canvasNodeId: In(missingIds), status: 'completed' as any, isDelete: 0 },
        order: { updatedAt: 'DESC' },
        take: 100,
      }),
      this.sunoRepo.find({
        where: { canvasId: cid, canvasNodeId: In(missingIds), status: 3 as any },
        order: { updatedAt: 'DESC' },
        take: 100,
      }),
    ]);

    const position = this.nextRepairPosition(doc);
    doc.transact(() => {
      for (const task of images) {
        const id = String(task.canvasNodeId || '');
        if (!id || yNodes.has(id) || !missingIds.includes(id)) continue;
        if (task.updatedAt && new Date(task.updatedAt).getTime() < cutoff.getTime()) continue;
        const snapshotNode = snapshotNodes.get(id);
        if (snapshotNode && String(snapshotNode?.type || '') === 'image') {
          const { id: _id, ...nodePayload } = snapshotNode;
          yNodes.set(id, nodePayload);
          restored.push(id);
          continue;
        }
        const urls = this.buildImageUrls(task);
        const url = urls[0];
        if (!url) continue;
        yNodes.set(id, {
          type: 'image',
          position,
          style: { width: '240px' },
          data: {
            title: '生成图片',
            content: url,
            contentImages: urls.length ? urls : [url],
            primaryIndex: 0,
            isObjectUrl: false,
            isLoading: false,
            error: null,
            progress: 100,
            imgDbId: task.id,
            imgGenInfo: {
              prompt: String(task.prompt || ''),
              mode: String(task.mode || task.version || ''),
              scale: String(task.scale || ''),
              size: String(task.size || ''),
              time: task.updatedAt ? new Date(task.updatedAt).getTime() : Date.now(),
            },
          },
        });
        restored.push(id);
      }

      for (const task of videos) {
        const id = String(task.canvasNodeId || '');
        if (!id || yNodes.has(id) || !missingIds.includes(id)) continue;
        if (task.updatedAt && new Date(task.updatedAt).getTime() < cutoff.getTime()) continue;
        const snapshotNode = snapshotNodes.get(id);
        if (snapshotNode && String(snapshotNode?.type || '') === 'video') {
          const { id: _id, ...nodePayload } = snapshotNode;
          yNodes.set(id, nodePayload);
          restored.push(id);
          continue;
        }
        const info = this.parseJsonMaybe(task.video_info) || {};
        const url = String(task.video_url || info.video_url || info.videoUrl || info.data?.video_url || info.data?.videoUrl || '').trim();
        if (!url) continue;
        const coverUrl = String(task.cover_url || info.cover_url || info.coverUrl || info.data?.cover_url || info.data?.coverUrl || '').trim();
        const draftMetadata = seedanceTaskMetadata(task);
        yNodes.set(id, {
          type: 'video',
          position,
          style: { width: '240px' },
          data: {
            title: '生成视频',
            content: url,
            coverUrl,
            isObjectUrl: false,
            isLoading: false,
            progress: 100,
            error: null,
            videoGenRunId: String(task.id),
            ...(draftMetadata.draft ? { seedanceDraftTask: {
              draft: true, status: 'completed', taskId: draftMetadata.taskId, createdAt: draftMetadata.draftCreatedAt,
              model: draftMetadata.model, catalogModel: draftMetadata.catalogModel, userId: String(draftMetadata.userId),
              runId: String(task.id), nodeId: id,
              outputFormat: draftMetadata.output_format, returnLastFrame: draftMetadata.return_last_frame, watermark: draftMetadata.watermark,
            } } : {}),
            ...(draftMetadata.draft === false && draftMetadata.draft_task_id ? { seedanceFinalSource: {
              nodeId: id,
              task: {
                draft: true, status: 'completed', taskId: draftMetadata.draft_task_id, createdAt: draftMetadata.draftSourceCreatedAt || '',
                model: draftMetadata.model, catalogModel: draftMetadata.catalogModel, userId: String(draftMetadata.userId),
              },
              body: { output_format: draftMetadata.output_format, return_last_frame: draftMetadata.return_last_frame, watermark: draftMetadata.watermark },
            } } : {}),
          },
        });
        restored.push(id);
      }

      for (const task of music) {
        const id = String(task.canvasNodeId || '');
        if (!id || yNodes.has(id) || !missingIds.includes(id)) continue;
        if ((task as any).deletedAt) continue;
        if (task.updatedAt && new Date(task.updatedAt).getTime() < cutoff.getTime()) continue;
        const snapshotNode = snapshotNodes.get(id);
        if (snapshotNode && String(snapshotNode?.type || '') === 'music') {
          const { id: _id, ...nodePayload } = snapshotNode;
          yNodes.set(id, nodePayload);
          restored.push(id);
          continue;
        }
        const url = String(task.musicUrl || '').trim();
        if (!url) continue;
        yNodes.set(id, {
          type: 'music',
          position,
          style: { width: '240px' },
          data: {
            title: task.title || '生成音乐',
            content: url,
            isLoading: false,
            progress: 100,
            error: null,
            musicGenInfo: {
              runId: String(task.id),
              status: 'completed',
              musicUrl: url,
              imageUrl: task.imageUrl || '',
              videoUrl: task.videoUrl || '',
              title: task.title || '',
              prompt: task.prompt || '',
            },
          },
        });
        restored.push(id);
      }
    }, 'canvas-repair');

    if (restored.length) {
      this.logger.warn(`repair_generated_orphan_nodes ${cid} ${reason} ${restored.join(',')}`);
      this.dirty.set(cid, true);
    }
    return restored;
  }

  private captureBaseline(canvasId: string, doc: Y.Doc) {
    const cid = String(canvasId || '').trim();
    if (!cid) return;
    try {
      this.loadBaselines.set(cid, buildCanvasDocBaseline(doc));
    } catch {}
  }

  private captureExpandedBaseline(canvasId: string, doc: Y.Doc) {
    const cid = String(canvasId || '').trim();
    if (!cid) return { expanded: false, previousNodeCount: 0, previousEdgeCount: 0, nodeCount: 0, edgeCount: 0 };
    try {
      const current = buildCanvasDocBaseline(doc);
      const previous = this.loadBaselines.get(cid);
      const result = {
        expanded: false,
        previousNodeCount: Number(previous?.nodeCount || 0),
        previousEdgeCount: Number(previous?.edgeCount || 0),
        nodeCount: current.nodeCount,
        edgeCount: current.edgeCount,
      };
      if (!previous || current.nodeCount > previous.nodeCount || current.edgeCount > previous.edgeCount) {
        this.loadBaselines.set(cid, current);
        result.expanded = true;
        CanvasAuditLogger.write('baseline_expanded', {
          canvasId: cid,
          previousNodeCount: result.previousNodeCount,
          previousEdgeCount: result.previousEdgeCount,
          nodeCount: current.nodeCount,
          edgeCount: current.edgeCount,
        });
      }
      return result;
    } catch {
      return { expanded: false, previousNodeCount: 0, previousEdgeCount: 0, nodeCount: 0, edgeCount: 0 };
    }
  }

  private async warmupAuthorityRedisSnapshot(canvasId: string, doc: Y.Doc, loadSource: string) {
    const cid = String(canvasId || '').trim();
    if (!cid || !doc || !['canvas-entity-content', 'mysql-snapshot'].includes(String(loadSource || ''))) return;
    const counts = canvasDocCounts(doc);
    if (counts.nodeCount === 0 && counts.edgeCount === 0) return;
    try {
      const state = Y.encodeStateAsUpdate(doc);
      const b64 = Buffer.from(state).toString('base64');
      await this.redisSync.setSnapshotV2(cid, b64);
      CanvasAuditLogger.write('authority_warmup_redis', {
        canvasId: cid,
        source: loadSource,
        nodeCount: counts.nodeCount,
        edgeCount: counts.edgeCount,
      });
    } catch {}
  }

  async onModuleInit() {
    const gateway = this;
    let server: any = null;

    // Ensure Redis connection or basic setup if needed
    try {
      await this.redisSync.setState('__canvas_test__', Buffer.from('ok').toString('base64'), 60);
    } catch {}

    const broadcastPersistEvent = (name: string, doc: Y.Doc, event: any, auditEvent: string) => {
      const canvasId = String(name || '').trim();
      if (!canvasId) return;
      try {
        const delivered = CanvasCollabHub.broadcast(canvasId, event);
        CanvasAuditLogger.write(`${auditEvent}_sse_broadcast`, {
          canvasId,
          type: event?.type,
          listeners: CanvasCollabHub.listenerCount(canvasId),
          delivered,
        });
      } catch {}
      try {
        const payload = JSON.stringify(event);
        const liveDoc = (server as any)?.documents?.get?.(canvasId);
        const broadcaster = typeof liveDoc?.broadcastStateless === 'function' ? liveDoc : doc;
        if (typeof (broadcaster as any)?.broadcastStateless === 'function') {
          (broadcaster as any).broadcastStateless(payload);
          CanvasAuditLogger.write(`${auditEvent}_broadcast`, {
            canvasId,
            type: event?.type,
            delivered: true,
            connections: Number(liveDoc?.getConnectionsCount?.() || 0),
          });
        }
      } catch (e) {
        try {
          CanvasAuditLogger.write(`${auditEvent}_broadcast`, {
            canvasId,
            type: event?.type,
            delivered: false,
            reason: String((e as any)?.message || e || 'broadcast_failed'),
          });
        } catch {}
      }
    };

    const summarizeDocIdentity = (doc: Y.Doc) => {
      const yNodes = doc.getMap<any>('nodes');
      const yEdges = doc.getMap<any>('edges');
      const nodeIds: string[] = [];
      const edgeIds: string[] = [];
      yNodes.forEach((_value: any, key: string) => nodeIds.push(String(key || '')));
      yEdges.forEach((_value: any, key: string) => edgeIds.push(String(key || '')));
      return {
        nodeCount: yNodes.size,
        edgeCount: yEdges.size,
        nodeIds: nodeIds.filter(Boolean),
        edgeIds: edgeIds.filter(Boolean),
      };
    };

    const scheduleSnapshotSave = (name: string, doc: Y.Doc) => {
      try {
        const rawDebounceMs = Number(process.env.CANVAS_SNAPSHOT_DEBOUNCE_MS || 5000);
        const debounceMs = Math.max(500, Math.min(60000, isFinite(rawDebounceMs) ? rawDebounceMs : 5000));
        const st = gateway.stateTimers.get(name);
        if (st) {
          clearTimeout(st);
          gateway.stateTimers.delete(name);
        }

        const timer = setTimeout(async () => {
          try {
            gateway.stateTimers.delete(name);
            if (!gateway.dirty.get(name)) return;
            await saveCanvasState(name, doc);
          } catch (err) {
            gateway.logger.error(`debounce_save_error ${name} ${(err as any)?.message}`);
          }
        }, debounceMs);

        gateway.stateTimers.set(name, timer);
      } catch {}
    };

    const handleObservedDocChange = async (nameInput: string, doc: Y.Doc, source: 'doc-update' | 'on-change', update?: Uint8Array, origin?: any) => {
      const name = String(nameInput || '').trim();
      if (!name || !doc) return;
      if (origin === 'quarantine-confirm') {
        try {
          gateway.dirty.set(name, false);
        } catch {}
        return;
      }
      try {
        if (update) await gateway.redisSync.appendUpdate(name, Buffer.from(update).toString('base64'));
      } catch {}
      scheduleSnapshotSave(name, doc);
      try {
        gateway.dirty.set(name, true);
      } catch {}
      const baseline = gateway.captureExpandedBaseline(name, doc);
      const summary = summarizeDocIdentity(doc);
      CanvasAuditLogger.write(update ? 'server_update_received' : 'server_change_observed', {
        canvasId: name,
        source,
        origin: typeof origin === 'string' ? origin : String(origin?.constructor?.name || origin || ''),
        updateBytes: update ? Number((update as any)?.byteLength || (update as any)?.length || 0) : 0,
        nodeCount: summary.nodeCount,
        edgeCount: summary.edgeCount,
        baselineExpanded: !!baseline.expanded,
      });
      broadcastPersistEvent(name, doc, {
        type: 'canvas/persist:update-observed',
        payload: {
          canvasId: name,
          source,
          nodeCount: summary.nodeCount,
          edgeCount: summary.edgeCount,
          nodeIds: summary.nodeIds,
          edgeIds: summary.edgeIds,
          baselineExpanded: !!baseline.expanded,
          previousNodeCount: baseline.previousNodeCount,
          previousEdgeCount: baseline.previousEdgeCount,
          observedAt: Date.now(),
        },
        time: Date.now(),
      }, 'persist_update_observed');
      try {
        const ackTime = Date.now();
        const acks = collectCanvasPersistOpAcks({
          doc,
          canvasId: name,
          summary,
          seen: gateway.ackedOpIds,
          now: ackTime,
        });
        for (const ack of acks) {
          broadcastPersistEvent(name, doc, {
            type: 'canvas/persist:op-ack',
            payload: ack,
            time: ack.observedAt || ackTime,
          }, 'persist_op_ack');
        }
      } catch {}
    };

    const saveCanvasState = async (name: string, doc: Y.Doc) => {
      try {
        try {
          await gateway.repairGeneratedOrphanNodes(name, doc, 'before-save');
        } catch (e) {
          try {
            gateway.logger.warn(`repair_before_save_failed ${name} ${(e as any)?.message}`);
          } catch {}
        }
        const state = Y.encodeStateAsUpdate(doc);
        const b64 = Buffer.from(state).toString('base64');
        const baseline = gateway.loadBaselines.get(name) || buildCanvasDocBaseline(doc);
        const decision = evaluateCanvasDocHealth(doc, baseline);
        if (!gateway.loadBaselines.has(name)) {
          gateway.loadBaselines.set(name, baseline);
        }
        try {
          hocuspocusLogger.debug('save_canvas_health', {
            canvasId: name,
            reason: decision.reason,
            decision: decision.allow ? 'allow' : 'quarantine',
            details: decision.details || {},
          });
        } catch {}
        CanvasAuditLogger.write('save_health', {
          canvasId: name,
          decision: decision.allow ? 'allow' : 'quarantine',
          reason: decision.reason,
          details: decision.details || {},
        });
        if (!decision.allow) {
          let quarantine: any = null;
          let quarantineReused = false;
          const signature = gateway.buildQuarantineSignature(decision);
          try {
            const result = await gateway.getOrCreateQuarantineSnapshot(name, b64, decision, signature);
            quarantine = result.quarantine;
            quarantineReused = result.reused;
          } catch (e) {
            try {
              gateway.logger.warn(`quarantine_snapshot_failed ${name} ${(e as any)?.message}`);
            } catch {}
          }
          CanvasAuditLogger.write(quarantineReused ? 'quarantine_reused' : 'quarantine_created', {
            canvasId: name,
            quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
            key: quarantine?.key,
            reason: decision.reason,
            details: decision.details || {},
            signature,
          });
          try {
            const delivered = CanvasCollabHub.broadcast(name, {
              type: 'canvas/persist:quarantine',
              payload: {
                canvasId: name,
                quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
                reason: decision.reason,
                details: decision.details || {},
              },
              time: Date.now(),
            });
            CanvasAuditLogger.write('quarantine_sse_broadcast', {
              canvasId: name,
              quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
              listeners: CanvasCollabHub.listenerCount(name),
              delivered,
            });
          } catch {}
          try {
            const payload = JSON.stringify({
              type: 'canvas/persist:quarantine',
              payload: {
                canvasId: name,
                quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
                reason: decision.reason,
                details: decision.details || {},
              },
              time: Date.now(),
            });
            const liveDoc = (server as any)?.documents?.get?.(name);
            const broadcaster = typeof liveDoc?.broadcastStateless === 'function' ? liveDoc : doc;
            if (typeof (broadcaster as any)?.broadcastStateless === 'function') {
              (broadcaster as any).broadcastStateless(payload);
              CanvasAuditLogger.write('quarantine_broadcast', {
                canvasId: name,
                quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
                delivered: true,
                connections: Number(liveDoc?.getConnectionsCount?.() || 0),
              });
            } else {
              CanvasAuditLogger.write('quarantine_broadcast', {
                canvasId: name,
                quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
                delivered: false,
                reason: 'broadcastStateless_unavailable',
                docType: doc?.constructor?.name,
                liveDocType: liveDoc?.constructor?.name,
              });
            }
          } catch (e) {
            try {
              CanvasAuditLogger.write('quarantine_broadcast', {
                canvasId: name,
                quarantineId: quarantine?.ts ? String(quarantine.ts) : '',
                delivered: false,
                reason: String((e as any)?.message || e || 'broadcast_failed'),
              });
            } catch {}
          }
          try {
            await gateway.redisSync.clearUpdates(name);
          } catch {}
          try {
            gateway.dirty.set(name, false);
          } catch {}
          return;
        }

        const saveStages: Record<string, { status: 'pending' | 'ok' | 'failed'; error?: string }> = {
          redisSnapshot: { status: 'pending' },
          redisMeta: { status: 'pending' },
          mysqlSnapshot: { status: 'pending' },
          mysqlCanvasContent: { status: 'pending' },
        };
        const markStageFailed = (stage: keyof typeof saveStages, error: any) => {
          saveStages[stage] = {
            status: 'failed',
            error: String((error as any)?.message || error || 'unknown_error').slice(0, 500),
          };
          try {
            CanvasAuditLogger.write('save_stage_failed', {
              canvasId: name,
              stage,
              error: saveStages[stage].error,
            });
          } catch {}
        };

        // 1. Save Snapshot to Redis
        try {
          await gateway.redisSync.setSnapshotV2(name, b64);
          saveStages.redisSnapshot = { status: 'ok' };
        } catch (e) {
          markStageFailed('redisSnapshot', e);
        }
        try {
          await gateway.redisSync.setMeta(name, { updated_at: Date.now() });
          saveStages.redisMeta = { status: 'ok' };
        } catch (e) {
          markStageFailed('redisMeta', e);
        }

        // 2. Save Snapshot to MySQL (History)
        try {
          await gateway.snapshotService.saveAndTrimFromDoc(name, doc);
          saveStages.mysqlSnapshot = { status: 'ok' };
        } catch (e) {
          markStageFailed('mysqlSnapshot', e);
        }

        // 3. Save Content to CanvasEntity (JSON for fallback/API)
        try {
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
          const one = await gateway.canvasRepo.findOne({ where: { canvasId: name } });
          if (one) {
            await gateway.canvasRepo
              .createQueryBuilder()
              .update(CanvasEntity)
              .set({
                content,
                version: () => 'version + 1',
                updatedAt: () => 'CURRENT_TIMESTAMP',
              })
              .where('id = :id', { id: one.id })
              .execute();
          }
          saveStages.mysqlCanvasContent = { status: 'ok' };
        } catch (e) {
          markStageFailed('mysqlCanvasContent', e);
        }

        // Reset dirty flag
        try {
          gateway.dirty.set(name, false);
        } catch {}
        try {
          gateway.captureBaseline(name, doc);
        } catch {}
        try {
          const summary = summarizeDocIdentity(doc);
          const savedAt = Date.now();
          broadcastPersistEvent(name, doc, {
            type: 'canvas/persist:snapshot-saved',
            payload: {
              canvasId: name,
              nodeCount: summary.nodeCount,
              edgeCount: summary.edgeCount,
              nodeIds: summary.nodeIds,
              edgeIds: summary.edgeIds,
              saveStages,
              savedAt,
            },
            time: savedAt,
          }, 'persist_snapshot_saved');
        } catch {}
      } catch (e) {
        try {
          gateway.logger.error(`save_canvas_error ${name} ${(e as any)?.message}`);
        } catch {}
      }
    };

    const attachListener = (name: string, doc: Y.Doc) => {
      try {
        if (gateway.listened.has(doc)) return;
        gateway.listened.add(doc);

        doc.on('update', async (update: Uint8Array, origin?: any) => {
          try {
            await handleObservedDocChange(name, doc, 'doc-update', update, origin);
          } catch (e) {
            hocuspocusLogger.error('update_failed', e, { name });
          }
        });
      } catch {}
    };

    try {
      const Hocus = require('@hocuspocus/server');
      const Ctor = Hocus?.Hocuspocus;
      if (!Ctor) {
        hocuspocusLogger.error('server_unavailable', new Error('hocuspocus/server not available'));
        return;
      }

      const requireActiveSession = async (context: { userId: number; token: string; expiresAt: number }) => {
        if (!context?.expiresAt || Date.now() >= context.expiresAt) throw new Error('session-expired');
        await gateway.sessionCache.checkTokenAuth(context.token, { user: { id: context.userId } });
      };
      const isRoomMember = async (name: string, userId: number) => {
        const canvas = await gateway.canvasRepo.findOne({
          where: { canvasId: name }, select: { canvasId: true, userId: true, teamId: true, teamShareActive: true },
        });
        return canAccessCanvasRecord(userId, canvas, gateway.teamService, async (canvasId, id) =>
          !!(await gateway.shareRepo.findOne({ where: { canvasId, userId: id, active: 1 } })));
      };
      server = new Ctor({
        debounce: 0,

        async onConnect(data) {
          try {
            hocuspocusLogger.debug('connect', { canvasId: String((data as any)?.documentName || '') });
          } catch {}
        },
        async onAuthenticate(data) {
          const name = String(data.documentName || '').trim();
          const token = extractCanvasAuthToken(data);
          const payload = verifyCanvasAuthToken(token);
          const userId = extractCanvasAuthUserId(payload);
          let allowed = false;
          if (name && userId) {
            try {
              await gateway.sessionCache.checkTokenAuth(token, { user: { id: userId } });
              allowed = await isRoomMember(name, userId);
            } catch { allowed = false; }
          }
          CanvasAuditLogger.write(allowed ? 'yjs_auth_allowed' : 'yjs_auth_rejected', {
            canvasId: name, userId, hasToken: !!token,
          });
          if (!allowed) throw new Error('permission-denied');
          return { userId, token, canvasId: name, expiresAt: Number(payload.exp) * 1000 };
        },
        async connected({ connection, context }) {
          const check = async () => {
            try {
              await requireActiveSession(context);
              if (!(await isRoomMember(context.canvasId, context.userId))) throw new Error('permission-denied');
            } catch {
              connection.close({ code: 4401, reason: 'session-expired' });
            }
          };
          context.sessionTimer = setInterval(check, 15000);
          await check();
        },
        async beforeHandleMessage({ context }) {
          await requireActiveSession(context);
        },
        async onDisconnect(data) {
          clearInterval(data.context?.sessionTimer);
          try {
            const name = String((data as any)?.documentName || '');
            const doc = (data as any)?.document as Y.Doc;
            const cid = String((data as any)?.connection?.parameters?.clientId || (data as any)?.parameters?.clientId || '');

            if (doc && cid) {
              try {
                doc.transact(() => {
                  const yLocks = doc.getMap<any>('locks');
                  yLocks.forEach((v: any, k: string) => {
                    if (String(v || '') === cid) {
                      try {
                        yLocks.delete(k);
                      } catch {}
                    }
                  });
                }, 'locks');
              } catch {}
            }

            if (doc && name) {
              // Clear pending timer before forced save to avoid double save
              try {
                const st = gateway.stateTimers.get(name.trim());
                if (st) {
                  clearTimeout(st);
                  gateway.stateTimers.delete(name.trim());
                }
              } catch {}

              // Force save on disconnect to ensure consistency
              await saveCanvasState(name.trim(), doc);

              // If no clients left, clear Redis data to save space
              const clientsCount = (data as any)?.clientsCount;
              if (typeof clientsCount === 'number' && clientsCount <= 0) {
                try {
                  hocuspocusLogger.debug('clearing_redis_room', { canvasId: name, count: clientsCount });
                  // Clear any pending debounce timers to prevent reviving Redis data
                  const st = gateway.stateTimers.get(name.trim());
                  if (st) {
                    clearTimeout(st);
                    gateway.stateTimers.delete(name.trim());
                  }

                  await gateway.redisSync.clearRoom(name.trim());
                  // We also remove it from local memory cache if we want to be fully stateless,
                  // but Hocuspocus might manage the doc lifecycle itself.
                  // If we delete from Redis, next load MUST come from MySQL.
                  gateway.docs.delete(name.trim());
                } catch {}
              }
            }

            try {
              hocuspocusLogger.debug('disconnect', { canvasId: name, connectionId: cid });
            } catch {}
          } catch {}
        },
        async onAwarenessUpdate(data) {
          try {
            const doc = (data as any)?.document as Y.Doc;
            const aw = (data as any)?.awareness;
            if (doc && aw && typeof aw.getStates === 'function') {
              const online: Record<string, 1> = {};
              try {
                aw.getStates().forEach((s: any, clientId: number) => {
                  const id = String((s && s.cid) || clientId);
                  if (id) online[id] = 1;
                });
              } catch {}
              try {
                doc.transact(() => {
                  const yLocks = doc.getMap<any>('locks');
                  yLocks.forEach((v: any, k: string) => {
                    const owner = String(v || '');
                    if (owner && !online[owner]) {
                      try {
                        yLocks.delete(k);
                      } catch {}
                    }
                  });
                }, 'locks');
              } catch {}
            }
          } catch {}
        },
        async onLoadDocument(data) {
          try {
            hocuspocusLogger.debug('load', { canvasId: String((data as any)?.documentName || '') });
          } catch {}
          const name = String(data.documentName || '').trim();

          // Check memory cache
          const existing = gateway.docs.get(name);
          if (existing) {
            const existingCounts = canvasDocCounts(existing);
            if (existingCounts.nodeCount === 0 && existingCounts.edgeCount === 0) {
              try {
                const candidates: any[] = [{ source: 'memory', doc: existing, replayedUpdateCount: 0 }];
                const snap = await gateway.snapshotRepo
                  .createQueryBuilder('s')
                  .where('s.canvasId = :cid', { cid: name })
                  .orderBy('s.createdAt', 'DESC')
                  .addOrderBy('s.id', 'DESC')
                  .take(1)
                  .getOne();
                if (snap?.state) {
                  const raw = await decodeCanvasSnapshotBytes(snap.state, (snap as any).stateEncoding);
                  const mysqlDoc = new Y.Doc();
                  Y.applyUpdate(mysqlDoc, new Uint8Array(raw));
                  candidates.push({ source: 'mysql-snapshot', doc: mysqlDoc, replayedUpdateCount: 0 });
                }
                const one = await gateway.canvasRepo.findOne({ where: { canvasId: name } });
                const contentDoc = docFromCanvasEntityContent(one?.content);
                if (contentDoc) candidates.push({ source: 'canvas-entity-content', doc: contentDoc, replayedUpdateCount: 0 });
                const selected = selectCanvasAuthorityCandidate(candidates);
                if (selected.blockedEmptyCandidate && selected.doc !== existing) {
                  try {
                    existing.transact(() => {
                      const yNodes = existing.getMap<any>('nodes');
                      const yEdges = existing.getMap<any>('edges');
                      yNodes.clear();
                      yEdges.clear();
                      selected.doc.getMap<any>('nodes').forEach((value: any, key: string) => yNodes.set(String(key), { ...(value || {}) }));
                      selected.doc.getMap<any>('edges').forEach((value: any, key: string) => yEdges.set(String(key), { ...(value || {}) }));
                    }, 'authority-empty-blocked');
                  } catch {}
                  CanvasAuditLogger.write('authority_empty_blocked', {
                    canvasId: name,
                    from: 'memory',
                    selectedSource: selected.source,
                    nodeCount: selected.nodeCount,
                    edgeCount: selected.edgeCount,
                  });
                  await gateway.warmupAuthorityRedisSnapshot(name, existing, selected.source);
                }
              } catch {}
            }
            try {
              attachListener(name, existing);
            } catch {}
            try {
              await gateway.repairGeneratedOrphanNodes(name, existing, 'memory-load');
            } catch (e) {
              try {
                gateway.logger.warn(`repair_memory_load_failed ${name} ${(e as any)?.message}`);
              } catch {}
            }
            if (!gateway.loadBaselines.has(name)) {
              try {
                gateway.captureBaseline(name, existing);
              } catch {}
            }
            return existing;
          }

          // Check loading promises to prevent race conditions
          if (gateway.loadingPromises.has(name)) {
            return gateway.loadingPromises.get(name);
          }

          const loadTask = (async () => {
            const doc = new Y.Doc();
            try {
              const useRedis = String(process.env.CANVAS_SYNC_USE_REDIS || '').toLowerCase() === 'true';
              let loadedFromRedis = false;
              let loadSource = 'empty';
              let pendingUpdateCount = 0;
              const candidates: any[] = [];

              // 1. Try Redis Snapshot
              if (useRedis) {
                try {
                  const b64v2 = await gateway.redisSync.getSnapshotV2(name);
                  const b64v1 = !b64v2 ? await gateway.redisSync.getLatestState(name) : null;
                  const b64 = b64v2 || b64v1;
                  if (b64) {
                    const raw = Buffer.from(b64, 'base64');
                    Y.applyUpdate(doc, new Uint8Array(raw));
                    loadedFromRedis = true;
                    loadSource = b64v2 ? 'redis-snapshot-v2' : 'redis-state-v1';
                  }
                } catch {}
              }
              if (loadedFromRedis) candidates.push({ source: loadSource, doc, replayedUpdateCount: 0 });

              // 2. Try MySQL Snapshot (Fallback)
              if (!loadedFromRedis || canvasDocCounts(doc).nodeCount === 0) {
                try {
                  const snap = await gateway.snapshotRepo
                    .createQueryBuilder('s')
                    .where('s.canvasId = :cid', { cid: name })
                    .orderBy('s.createdAt', 'DESC')
                    .addOrderBy('s.id', 'DESC')
                    .take(1)
                    .getOne();

                  if (snap?.state) {
                    const mysqlDoc = loadedFromRedis ? new Y.Doc() : doc;
                    const raw = await decodeCanvasSnapshotBytes(snap.state, (snap as any).stateEncoding);
                    Y.applyUpdate(mysqlDoc, new Uint8Array(raw));
                    if (!loadedFromRedis) {
                      loadSource = 'mysql-snapshot';
                    } else {
                      candidates.push({ source: 'mysql-snapshot', doc: mysqlDoc, replayedUpdateCount: 0 });
                    }
                    if (canvasDocCounts(mysqlDoc).nodeCount === 0 && canvasDocCounts(mysqlDoc).edgeCount === 0) {
                      const one = await gateway.canvasRepo.findOne({ where: { canvasId: name } });
                      const contentDoc = docFromCanvasEntityContent(one?.content);
                      if (contentDoc && (canvasDocCounts(contentDoc).nodeCount > 0 || canvasDocCounts(contentDoc).edgeCount > 0)) {
                        if (!loadedFromRedis) {
                          doc.transact(() => {
                            const yNodes = doc.getMap<any>('nodes');
                            const yEdges = doc.getMap<any>('edges');
                            yNodes.clear();
                            yEdges.clear();
                            contentDoc.getMap<any>('nodes').forEach((value: any, key: string) => yNodes.set(String(key), { ...(value || {}) }));
                            contentDoc.getMap<any>('edges').forEach((value: any, key: string) => yEdges.set(String(key), { ...(value || {}) }));
                          });
                          loadSource = 'canvas-entity-content';
                        } else {
                          candidates.push({ source: 'canvas-entity-content', doc: contentDoc, replayedUpdateCount: 0 });
                        }
                      }
                    }
                  } else {
                    // 3. Try CanvasEntity Content (Last Resort)
                    const one = await gateway.canvasRepo.findOne({ where: { canvasId: name } });
                    const contentDoc = docFromCanvasEntityContent(one?.content);
                    if (contentDoc) {
                      if (!loadedFromRedis) {
                        doc.transact(() => {
                          const yNodes = doc.getMap<any>('nodes');
                          const yEdges = doc.getMap<any>('edges');
                          contentDoc.getMap<any>('nodes').forEach((value: any, key: string) => yNodes.set(String(key), { ...(value || {}) }));
                          contentDoc.getMap<any>('edges').forEach((value: any, key: string) => yEdges.set(String(key), { ...(value || {}) }));
                        });
                        loadSource = 'canvas-entity-content';
                      } else {
                        candidates.push({ source: 'canvas-entity-content', doc: contentDoc, replayedUpdateCount: 0 });
                      }
                    }
                  }
                } catch {}
              }
              if (!loadedFromRedis) candidates.push({ source: loadSource, doc, replayedUpdateCount: 0 });

              // 4. Apply Pending Updates from Redis Stream
              try {
                const meta = await gateway.redisSync.getMeta(name);
                const arr = await gateway.redisSync.rangeUpdates(name, meta?.last_stream_id || '0-0');
                pendingUpdateCount = Array.isArray(arr) ? arr.length : 0;
                doc.transact(() => {
                  for (const it of arr as any[]) {
                    try {
                      const rec: any = (it && (it.message || it.value || (Array.isArray(it) ? it[1] : {}))) || {};
                      const b64 = String(rec?.b64 || '');
                      if (b64) {
                        Y.applyUpdate(doc, new Uint8Array(Buffer.from(b64, 'base64')));
                      }
                    } catch {}
                  }
                });

                // Clean up stream if too long
                try {
                  await gateway.redisSync.trimUpdates(name, Number(process.env.CANVAS_TRIM_MAXLEN || 1000));
                } catch {}
              } catch {}
              try {
                if (loadedFromRedis) {
                  const selected = selectCanvasAuthorityCandidate(candidates.map((candidate) => {
                    if (candidate.doc === doc) return { ...candidate, replayedUpdateCount: pendingUpdateCount };
                    return candidate;
                  }));
                  if (selected.blockedEmptyCandidate && selected.doc !== doc) {
                    doc.transact(() => {
                      const yNodes = doc.getMap<any>('nodes');
                      const yEdges = doc.getMap<any>('edges');
                      yNodes.clear();
                      yEdges.clear();
                      selected.doc.getMap<any>('nodes').forEach((value: any, key: string) => yNodes.set(String(key), { ...(value || {}) }));
                      selected.doc.getMap<any>('edges').forEach((value: any, key: string) => yEdges.set(String(key), { ...(value || {}) }));
                    }, 'authority-empty-blocked');
                    loadSource = selected.source;
                    CanvasAuditLogger.write('authority_empty_blocked', {
                      canvasId: name,
                      from: 'redis',
                      selectedSource: selected.source,
                      nodeCount: selected.nodeCount,
                      edgeCount: selected.edgeCount,
                    });
                  }
                }
              } catch {}
              await gateway.warmupAuthorityRedisSnapshot(name, doc, loadSource);
              try {
                await gateway.repairGeneratedOrphanNodes(name, doc, 'after-load');
              } catch (e) {
                try {
                  gateway.logger.warn(`repair_after_load_failed ${name} ${(e as any)?.message}`);
                } catch {}
              }
              try {
                gateway.captureBaseline(name, doc);
              } catch {}
              CanvasAuditLogger.write('load_baseline', {
                canvasId: name,
                source: loadSource,
                pendingUpdateCount,
                ...gateway.summarizeDocPositions(doc),
              });
            } catch (e) {
              try {
                gateway.logger.error(`load_doc_error ${name} ${(e as any)?.message}`);
              } catch {}
            }

            attachListener(name, doc);
            gateway.docs.set(name, doc);
            gateway.loadingPromises.delete(name);
            return doc;
          })();

          gateway.loadingPromises.set(name, loadTask);
          return loadTask;
        },
        async onChange(data) {
          try {
            const name = String((data as any)?.documentName || '');
            const doc = (data as any)?.document as Y.Doc;
            if (!name || !doc) return;
            await handleObservedDocChange(name, doc, 'on-change');
          } catch {}
        },
      });
      this.hocuspocusServer = server;
    } catch {}

    const httpServer: any =
      (this.httpAdapterHost as any).httpAdapter?.getHttpServer?.() || (this.httpAdapterHost as any).httpAdapter?.getInstance?.();
    if (!server) {
      try {
        this.logger.error('server not initialized');
      } catch {}
      return;
    }
    if (!httpServer) {
      try {
        this.logger.error('httpServer not found');
      } catch {}
      return;
    }
    try {
      this.logger.log('server_ready');
    } catch {}
    const wss = new WebSocketServer({ noServer: true, perMessageDeflate: { threshold: 1024 } });
    httpServer.on('upgrade', (request: any, socket: any, head: any) => {
      try {
        const url = new URL(request.url, `http://${request.headers.host}`);
        const pathname = String(url.pathname || '');

        if (!pathname.startsWith('/api/canvas/yjs')) {
          try {
            socket.destroy();
          } catch {}
          return;
        }
        wss.handleUpgrade(request, socket, head, (ws: any) => {
          try {
            server.handleConnection(ws, request);
            try {
              hocuspocusLogger.debug('ws_connected');
            } catch {}
          } catch {
            try {
              ws.close();
            } catch {}
          }
        });
      } catch {
        try {
          socket.destroy();
        } catch {}
      }
    });
  }
}
