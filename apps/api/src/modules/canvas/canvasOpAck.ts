import * as Y from 'yjs';

export type CanvasPersistOpAck = {
  canvasId: string;
  opId: string;
  type: string;
  accepted: boolean;
  nodeIds: string[];
  edgeIds: string[];
  observedAt: number;
};

const ACK_TYPES = new Set(['node_add', 'node_remove', 'edge_remove', 'canvas_clear', 'snapshot_restore']);

function normalizeStringArray(value: any) {
  return Array.isArray(value) ? value.map((id) => String(id || '').trim()).filter(Boolean) : [];
}

export function appendCanvasOpMeta(doc: Y.Doc, type: string, payload: any, clientId: string, now = Date.now()) {
  const eventType = String(type || '').trim();
  const opId = String(payload?.opId || '').trim();
  if (!eventType || !opId) return;
  const meta = doc.getMap<any>('meta');
  const prev = meta.get('recentCanvasOps');
  const ops = Array.isArray(prev) ? prev.slice(-199) : [];
  ops.push({
    type: eventType,
    opId,
    ids: normalizeStringArray(payload?.ids).length ? normalizeStringArray(payload?.ids) : normalizeStringArray([payload?.id || payload?.node?.id]),
    clientId: String(clientId || ''),
    ts: now,
  });
  meta.set('recentCanvasOps', ops.slice(-200));
}

export function collectCanvasPersistOpAcks(args: {
  doc: Y.Doc;
  canvasId: string;
  summary: { nodeIds?: string[]; edgeIds?: string[] };
  seen: Set<string>;
  now?: number;
}): CanvasPersistOpAck[] {
  const canvasId = String(args.canvasId || '').trim();
  if (!canvasId) return [];
  const now = Number(args.now || Date.now());
  const meta = args.doc.getMap<any>('meta');
  const recentDestructive = meta.get('recentDestructiveIntents');
  const recentOps = meta.get('recentCanvasOps');
  const raw = [
    ...(Array.isArray(recentDestructive) ? recentDestructive : []),
    ...(Array.isArray(recentOps) ? recentOps : []),
  ];
  const out: CanvasPersistOpAck[] = [];
  for (const item of raw) {
    const opId = String(item?.opId || '').trim();
    const type = String(item?.type || '').trim();
    if (!opId || !type || !ACK_TYPES.has(type) || args.seen.has(opId)) continue;
    args.seen.add(opId);
    out.push({
      canvasId,
      opId,
      type,
      accepted: true,
      nodeIds: normalizeStringArray(args.summary?.nodeIds),
      edgeIds: normalizeStringArray(args.summary?.edgeIds),
      observedAt: now,
    });
  }
  return out;
}
