import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as Y from 'yjs';
import { CanvasSnapshotEntity } from './canvasSnapshot.entity';
import { decodeCanvasSnapshotBytes, encodeCanvasSnapshotBytes } from './snapshotCompression';

@Injectable()
export class CanvasSnapshotService {
  constructor(
    @InjectRepository(CanvasSnapshotEntity)
    private readonly snapshotRepo: Repository<CanvasSnapshotEntity>,
  ) {}

  private maxSnapshotsPerCanvas() {
    const n = Number(process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS || 10);
    return Math.max(1, Math.min(1000, n));
  }

  async saveAndTrimFromDoc(canvasId: string, doc: Y.Doc) {
    const state = Y.encodeStateAsUpdate(doc);
    const vec = Y.encodeStateVector(doc);
    const encState = await encodeCanvasSnapshotBytes(state);
    const encVec = await encodeCanvasSnapshotBytes(vec);

    try {
      await this.snapshotRepo.insert({
        canvasId,
        state: encState.data,
        stateEncoding: encState.encoding,
        stateVector: encVec.data,
        stateVectorEncoding: encVec.encoding,
        lastUpdateId: 0,
      } as any);
    } catch {}
    try {
      const keep = this.maxSnapshotsPerCanvas();
      let before = 0;
      try {
        before = await this.snapshotRepo.createQueryBuilder('s').where('s.canvasId = :cid', { cid: canvasId }).getCount();
      } catch {}
      if (before > keep) {
        try {
          const keepRows: Array<{ id: number }> = await this.snapshotRepo.query(
            `SELECT id FROM \`canvas_snapshots\` WHERE \`canvasId\` = ? ORDER BY \`createdAt\` DESC, \`id\` DESC LIMIT ${keep}`,
            [canvasId],
          );
          const keepIds = (keepRows || []).map((r) => Number((r as any).id)).filter((x) => x > 0);
          if (keepIds.length) {
            const placeholders = keepIds.map(() => '?').join(',');
            await this.snapshotRepo.query(`DELETE FROM \`canvas_snapshots\` WHERE \`canvasId\` = ? AND \`id\` NOT IN (${placeholders})`, [
              canvasId,
              ...keepIds,
            ]);
          } else {
            await this.snapshotRepo.query(`DELETE FROM \`canvas_snapshots\` WHERE \`canvasId\` = ?`, [canvasId]);
          }
        } catch {}
      }
    } catch {}
  }

  async list(canvasId: string) {
    return this.snapshotRepo.find({
      where: { canvasId },
      order: { createdAt: 'DESC' },
      select: { id: true, createdAt: true },
    });
  }

  async getSnapshot(id: number, requireMember: (canvasId: string) => Promise<void>) {
    if (!Number.isSafeInteger(id) || id < 1) return null;
    const meta = await this.snapshotRepo.findOne({ where: { id }, select: { id: true, canvasId: true } });
    if (!meta) return null;
    await requireMember(meta.canvasId);
    const snap = await this.snapshotRepo.findOne({ where: { id, canvasId: meta.canvasId } });
    if (!snap) return null;
    const raw = await decodeCanvasSnapshotBytes(snap.state, (snap as any).stateEncoding);
    return {
      id: snap.id,
      canvasId: snap.canvasId,
      createdAt: snap.createdAt,
      state: raw.toString('base64'), // Convert raw update bytes to base64 for transport
    };
  }
}
