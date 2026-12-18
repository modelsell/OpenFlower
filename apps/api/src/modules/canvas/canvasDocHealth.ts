import * as Y from 'yjs';

export type CanvasDestructiveIntent = {
  type: string;
  ids: string[];
  clientId: string;
  ts: number;
};

export type CanvasDocBaseline = {
  nodeCount: number;
  edgeCount: number;
  nodeIds: Set<string>;
};

export type CanvasOrphanEdge = {
  id: string;
  source: string;
  target: string;
  missingIds: string[];
};

export type CanvasDocState = {
  nodeCount: number;
  edgeCount: number;
  nodeIds: Set<string>;
  orphanEdges: CanvasOrphanEdge[];
  destructiveIntents: CanvasDestructiveIntent[];
};

export type CanvasPersistDecision = {
  allow: boolean;
  reason: string;
  severity: 'normal' | 'quarantine';
  details: Record<string, any>;
};

const INTENT_TTL_MS = 24 * 60 * 60 * 1000;

function normalizeIntent(raw: any): CanvasDestructiveIntent | null {
  if (!raw || typeof raw !== 'object') return null;
  const type = String(raw.type || '').trim();
  const ids = Array.isArray(raw.ids) ? raw.ids.map((id: any) => String(id || '').trim()).filter(Boolean) : [];
  const clientId = String(raw.clientId || '').trim();
  const ts = Number(raw.ts || 0);
  if (!type || !Number.isFinite(ts) || ts <= 0) return null;
  return { type, ids, clientId, ts };
}

export function extractCanvasDocState(doc: Y.Doc): CanvasDocState {
  const yNodes = doc.getMap<any>('nodes');
  const yEdges = doc.getMap<any>('edges');
  const nodeIds = new Set<string>();
  const orphanEdges: CanvasOrphanEdge[] = [];

  yNodes.forEach((_v: any, k: string) => {
    const id = String(k || '').trim();
    if (id) nodeIds.add(id);
  });

  yEdges.forEach((edge: any, k: string) => {
    const id = String(k || '').trim();
    const source = String(edge?.source || '').trim();
    const target = String(edge?.target || '').trim();
    const missingIds = [source, target].filter((nodeId) => nodeId && !nodeIds.has(nodeId));
    if (id && missingIds.length) orphanEdges.push({ id, source, target, missingIds });
  });

  const meta = doc.getMap<any>('meta');
  const rawIntents = meta.get('recentDestructiveIntents');
  const destructiveIntents = (Array.isArray(rawIntents) ? rawIntents : [])
    .map(normalizeIntent)
    .filter(Boolean) as CanvasDestructiveIntent[];

  return {
    nodeCount: nodeIds.size,
    edgeCount: yEdges.size,
    nodeIds,
    orphanEdges,
    destructiveIntents,
  };
}

export function buildCanvasDocBaseline(doc: Y.Doc): CanvasDocBaseline {
  const state = extractCanvasDocState(doc);
  return {
    nodeCount: state.nodeCount,
    edgeCount: state.edgeCount,
    nodeIds: new Set(state.nodeIds),
  };
}

function isRecent(intent: CanvasDestructiveIntent, now: number) {
  return now - intent.ts >= 0 && now - intent.ts <= INTENT_TTL_MS;
}

function hasClearIntent(intents: CanvasDestructiveIntent[], now: number) {
  return intents.some((intent) => isRecent(intent, now) && ['canvas_clear', 'snapshot_restore'].includes(intent.type));
}

function hasNodeRemoveIntentFor(intents: CanvasDestructiveIntent[], droppedNodeIds: string[], now: number) {
  if (!droppedNodeIds.length) return false;
  const covered = new Set<string>();
  for (const intent of intents) {
    if (!isRecent(intent, now)) continue;
    if (['canvas_clear', 'snapshot_restore'].includes(intent.type)) return true;
    if (intent.type !== 'node_remove') continue;
    for (const id of intent.ids) covered.add(id);
  }
  return droppedNodeIds.every((id) => covered.has(id));
}

export function evaluateCanvasDocHealth(
  doc: Y.Doc,
  baseline?: CanvasDocBaseline | null,
  options: { now?: number } = {},
): CanvasPersistDecision {
  const now = Number(options.now || Date.now());
  const state = extractCanvasDocState(doc);
  const base = baseline || { nodeCount: 0, edgeCount: 0, nodeIds: new Set<string>() };
  const droppedNodeIds = Array.from(base.nodeIds).filter((id) => !state.nodeIds.has(id)).sort();
  const dropRatio = base.nodeCount > 0 ? droppedNodeIds.length / base.nodeCount : 0;
  const intentHit = hasNodeRemoveIntentFor(state.destructiveIntents, droppedNodeIds, now);
  const clearIntentHit = hasClearIntent(state.destructiveIntents, now);
  const baselineOrphanEdges = state.orphanEdges.filter((edge) => edge.missingIds.some((id) => base.nodeIds.has(id)));

  const details = {
    baselineNodeCount: base.nodeCount,
    baselineEdgeCount: base.edgeCount,
    currentNodeCount: state.nodeCount,
    currentEdgeCount: state.edgeCount,
    droppedNodeIds,
    dropRatio,
    orphanEdgeCount: baselineOrphanEdges.length,
    intentHit: intentHit || clearIntentHit,
    destructiveIntentCount: state.destructiveIntents.length,
  };

  if (baselineOrphanEdges.length) {
    return {
      allow: false,
      reason: 'orphan_edge_to_baseline_node',
      severity: 'quarantine',
      details: { ...details, orphanEdges: baselineOrphanEdges },
    };
  }

  if (base.nodeCount > 0 && state.nodeCount === 0 && !clearIntentHit) {
    return {
      allow: false,
      reason: 'empty_doc_without_clear_intent',
      severity: 'quarantine',
      details,
    };
  }

  if (base.nodeCount >= 3 && droppedNodeIds.length >= 2 && dropRatio >= 0.4 && !intentHit) {
    return {
      allow: false,
      reason: 'node_drop_without_intent',
      severity: 'quarantine',
      details,
    };
  }

  return { allow: true, reason: 'ok', severity: 'normal', details };
}
