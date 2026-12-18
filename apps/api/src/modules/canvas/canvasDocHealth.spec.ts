import * as Y from 'yjs';
import { buildCanvasDocBaseline, evaluateCanvasDocHealth } from './canvasDocHealth';

function makeDoc(nodeIds: string[], edges: Array<{ id: string; source: string; target: string }> = []) {
  const doc = new Y.Doc();
  const yNodes = doc.getMap<any>('nodes');
  const yEdges = doc.getMap<any>('edges');
  doc.transact(() => {
    for (const id of nodeIds) {
      yNodes.set(id, { type: 'image', position: { x: 0, y: 0 }, data: { title: id } });
    }
    for (const edge of edges) {
      yEdges.set(edge.id, { source: edge.source, target: edge.target });
    }
  });
  return doc;
}

function addIntent(doc: Y.Doc, type: string, ids: string[], ts = Date.now()) {
  const meta = doc.getMap<any>('meta');
  meta.set('recentDestructiveIntents', [{ type, ids, clientId: 'client-a', ts }]);
}

function addIntents(doc: Y.Doc, intents: Array<{ type: string; ids: string[]; ts?: number }>) {
  const meta = doc.getMap<any>('meta');
  meta.set(
    'recentDestructiveIntents',
    intents.map((intent) => ({
      type: intent.type,
      ids: intent.ids,
      clientId: 'client-a',
      ts: intent.ts ?? Date.now(),
    })),
  );
}

describe('canvasDocHealth', () => {
  test('quarantines a large node drop without destructive intent', () => {
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8']));
    const current = makeDoc(['n1', 'n2', 'n3', 'n4']);

    const decision = evaluateCanvasDocHealth(current, baseline, { now: Date.now() });

    expect(decision.allow).toBe(false);
    expect(decision.severity).toBe('quarantine');
    expect(decision.reason).toBe('node_drop_without_intent');
    expect(decision.details.droppedNodeIds).toEqual(['n5', 'n6', 'n7', 'n8']);
  });

  test('allows a large node drop when recent node_remove intent covers dropped ids', () => {
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8']));
    const current = makeDoc(['n1', 'n2', 'n3', 'n4']);
    addIntent(current, 'node_remove', ['n5', 'n6', 'n7', 'n8']);

    const decision = evaluateCanvasDocHealth(current, baseline, { now: Date.now() });

    expect(decision.allow).toBe(true);
    expect(decision.reason).toBe('ok');
    expect(decision.details.intentHit).toBe(true);
  });

  test('allows a large node drop when multiple recent node_remove intents cover dropped ids together', () => {
    const now = Date.now();
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8']));
    const current = makeDoc(['n1', 'n2', 'n3', 'n4']);
    addIntents(current, [
      { type: 'node_remove', ids: ['n5'], ts: now - 3000 },
      { type: 'node_remove', ids: ['n6', 'n7'], ts: now - 2000 },
      { type: 'node_remove', ids: ['n8'], ts: now - 1000 },
    ]);

    const decision = evaluateCanvasDocHealth(current, baseline, { now });

    expect(decision.allow).toBe(true);
    expect(decision.reason).toBe('ok');
    expect(decision.details.intentHit).toBe(true);
  });

  test('allows clear when canvas_clear intent is recent', () => {
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2', 'n3']));
    const current = makeDoc([]);
    addIntent(current, 'canvas_clear', []);

    const decision = evaluateCanvasDocHealth(current, baseline, { now: Date.now() });

    expect(decision.allow).toBe(true);
    expect(decision.reason).toBe('ok');
  });

  test('allows destructive intent within 24 hours', () => {
    const now = Date.now();
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2', 'n3', 'n4', 'n5']));
    const current = makeDoc(['n1', 'n2']);
    addIntent(current, 'node_remove', ['n3', 'n4', 'n5'], now - 23 * 60 * 60 * 1000);

    const decision = evaluateCanvasDocHealth(current, baseline, { now });

    expect(decision.allow).toBe(true);
    expect(decision.details.intentHit).toBe(true);
  });

  test('allows a single batch intent covering 150 deleted nodes', () => {
    const now = Date.now();
    const allIds = Array.from({ length: 160 }, (_, i) => `n${i}`);
    const keptIds = allIds.slice(0, 10);
    const droppedIds = allIds.slice(10);
    const baseline = buildCanvasDocBaseline(makeDoc(allIds));
    const current = makeDoc(keptIds);
    addIntent(current, 'node_remove', droppedIds, now - 1000);

    const decision = evaluateCanvasDocHealth(current, baseline, { now });

    expect(decision.allow).toBe(true);
    expect(decision.details.intentHit).toBe(true);
  });

  test('temporarily quarantines an empty canvas even when node_remove intents cover all dropped ids', () => {
    const now = Date.now();
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2', 'n3', 'n4']));
    const current = makeDoc([]);
    addIntents(current, [
      { type: 'node_remove', ids: ['n1'], ts: now - 3000 },
      { type: 'node_remove', ids: ['n2', 'n3', 'n4'], ts: now - 1000 },
    ]);

    const decision = evaluateCanvasDocHealth(current, baseline, { now });

    expect(decision.allow).toBe(false);
    expect(decision.reason).toBe('empty_doc_without_clear_intent');
    expect(decision.details.intentHit).toBe(true);
  });

  test('quarantines orphan edges that reference missing baseline nodes', () => {
    const baseline = buildCanvasDocBaseline(makeDoc(['n1', 'n2']));
    const current = makeDoc(['n1'], [{ id: 'e1', source: 'n1', target: 'n2' }]);

    const decision = evaluateCanvasDocHealth(current, baseline, { now: Date.now() });

    expect(decision.allow).toBe(false);
    expect(decision.reason).toBe('orphan_edge_to_baseline_node');
    expect(decision.details.orphanEdgeCount).toBe(1);
  });

  test('allows resize/style/data updates when node count is stable', () => {
    const baselineDoc = makeDoc(['n1', 'n2', 'n3']);
    const baseline = buildCanvasDocBaseline(baselineDoc);
    const current = makeDoc(['n1', 'n2', 'n3']);
    current.getMap<any>('nodes').set('n1', {
      type: 'image',
      position: { x: 0, y: 0 },
      style: { width: '320px' },
      data: { title: 'resized' },
    });

    const decision = evaluateCanvasDocHealth(current, baseline, { now: Date.now() });

    expect(decision.allow).toBe(true);
    expect(decision.reason).toBe('ok');
  });
});
