import * as Y from 'yjs';
import { appendCanvasOpMeta, collectCanvasPersistOpAcks } from './canvasOpAck';

describe('canvasOpAck', () => {
  test('collects destructive op ack from doc meta once', () => {
    const doc = new Y.Doc();
    doc.getMap<any>('meta').set('recentDestructiveIntents', [
      { type: 'node_remove', opId: 'op-1', ids: ['n1'], ts: Date.now() },
    ]);
    const seen = new Set<string>();

    const first = collectCanvasPersistOpAcks({
      doc,
      canvasId: 'canvas-a',
      summary: { nodeIds: ['n2'], edgeIds: [] },
      seen,
      now: 123,
    });
    const second = collectCanvasPersistOpAcks({
      doc,
      canvasId: 'canvas-a',
      summary: { nodeIds: ['n2'], edgeIds: [] },
      seen,
      now: 124,
    });

    expect(first).toEqual([{
      canvasId: 'canvas-a',
      opId: 'op-1',
      type: 'node_remove',
      accepted: true,
      nodeIds: ['n2'],
      edgeIds: [],
      observedAt: 123,
    }]);
    expect(second).toEqual([]);
  });

  test('appends node_add op metadata for generation gates', () => {
    const doc = new Y.Doc();
    appendCanvasOpMeta(doc, 'node_add', { id: 'n1', opId: 'op-add-1' }, 'client-a', 1000);

    const acks = collectCanvasPersistOpAcks({
      doc,
      canvasId: 'canvas-a',
      summary: { nodeIds: ['n1'], edgeIds: [] },
      seen: new Set(),
      now: 1001,
    });

    expect(acks[0].type).toBe('node_add');
    expect(acks[0].opId).toBe('op-add-1');
  });
});
