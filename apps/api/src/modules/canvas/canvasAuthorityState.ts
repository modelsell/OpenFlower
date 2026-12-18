import * as Y from 'yjs';

export type CanvasAuthorityCandidate = {
  source: string;
  doc: Y.Doc | null;
  replayedUpdateCount?: number;
};

export type CanvasAuthoritySelection = {
  doc: Y.Doc;
  source: string;
  nodeCount: number;
  edgeCount: number;
  replayedUpdateCount: number;
  blockedEmptyCandidate: boolean;
};

export function canvasDocCounts(doc: Y.Doc | null) {
  if (!doc) return { nodeCount: 0, edgeCount: 0 };
  return {
    nodeCount: doc.getMap<any>('nodes').size,
    edgeCount: doc.getMap<any>('edges').size,
  };
}

export function hasExplicitEmptyCanvasIntent(doc: Y.Doc | null, now = Date.now(), ttlMs = 24 * 60 * 60 * 1000) {
  if (!doc) return false;
  try {
    const raw = doc.getMap<any>('meta').get('recentDestructiveIntents');
    const intents = Array.isArray(raw) ? raw : [];
    return intents.some((intent: any) => {
      const type = String(intent?.type || '');
      const ts = Number(intent?.ts || 0);
      return ['canvas_clear', 'snapshot_restore'].includes(type) && ts > 0 && now - ts >= 0 && now - ts <= ttlMs;
    });
  } catch {
    return false;
  }
}

export function selectCanvasAuthorityCandidate(candidates: CanvasAuthorityCandidate[], options: { now?: number } = {}): CanvasAuthoritySelection {
  const now = Number(options.now || Date.now());
  const valid = (Array.isArray(candidates) ? candidates : []).filter((candidate) => !!candidate?.doc) as Array<CanvasAuthorityCandidate & { doc: Y.Doc }>;
  const first = valid[0];
  const nonEmpty = valid.find((candidate) => {
    const counts = canvasDocCounts(candidate.doc);
    return counts.nodeCount > 0 || counts.edgeCount > 0;
  });
  const firstCounts = canvasDocCounts(first?.doc || null);
  const shouldBlockEmpty = !!first
    && !!nonEmpty
    && first !== nonEmpty
    && firstCounts.nodeCount === 0
    && firstCounts.edgeCount === 0
    && !hasExplicitEmptyCanvasIntent(first.doc, now);
  const selected = shouldBlockEmpty ? nonEmpty! : (first || { source: 'empty', doc: new Y.Doc(), replayedUpdateCount: 0 });
  const counts = canvasDocCounts(selected.doc);
  return {
    doc: selected.doc,
    source: selected.source || 'empty',
    nodeCount: counts.nodeCount,
    edgeCount: counts.edgeCount,
    replayedUpdateCount: Number(selected.replayedUpdateCount || 0),
    blockedEmptyCandidate: shouldBlockEmpty,
  };
}

export function docFromCanvasEntityContent(content: any): Y.Doc | null {
  if (!content) return null;
  try {
    const parsed = typeof content === 'string' ? JSON.parse(String(content)) : content;
    const doc = new Y.Doc();
    const yNodes = doc.getMap<any>('nodes');
    const yEdges = doc.getMap<any>('edges');
    const nodes: any[] = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
    const edges: any[] = Array.isArray(parsed?.edges) ? parsed.edges : [];
    doc.transact(() => {
      for (const n of nodes) {
        const id = String(n?.id || '').trim();
        if (!id) continue;
        const { id: _id, ...rest } = n || {};
        yNodes.set(id, rest);
      }
      for (const e of edges) {
        const id = String(e?.id || '').trim();
        if (!id) continue;
        const { id: _id, ...rest } = e || {};
        yEdges.set(id, rest);
      }
    });
    return doc;
  } catch {
    return null;
  }
}
