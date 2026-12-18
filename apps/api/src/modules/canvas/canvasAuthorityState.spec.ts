import * as Y from 'yjs';
import { sign } from 'jsonwebtoken';
import { docFromCanvasEntityContent, hasExplicitEmptyCanvasIntent, selectCanvasAuthorityCandidate } from './canvasAuthorityState';

function makeDoc(ids: string[]) {
  const doc = new Y.Doc();
  const yNodes = doc.getMap<any>('nodes');
  doc.transact(() => {
    for (const id of ids) yNodes.set(id, { type: 'image' });
  });
  return doc;
}

describe('canvasAuthorityState', () => {
  test('blocks empty redis candidate when mysql has non-empty evidence', () => {
    const selected = selectCanvasAuthorityCandidate([
      { source: 'redis-snapshot-v2', doc: makeDoc([]) },
      { source: 'mysql-snapshot', doc: makeDoc(['n1']) },
    ]);

    expect(selected.source).toBe('mysql-snapshot');
    expect(selected.blockedEmptyCandidate).toBe(true);
    expect(selected.nodeCount).toBe(1);
  });

  test('allows empty candidate with explicit clear intent', () => {
    const empty = makeDoc([]);
    empty.getMap<any>('meta').set('recentDestructiveIntents', [{ type: 'canvas_clear', ids: [], ts: Date.now() }]);

    expect(hasExplicitEmptyCanvasIntent(empty)).toBe(true);
    const selected = selectCanvasAuthorityCandidate([
      { source: 'redis-snapshot-v2', doc: empty },
      { source: 'mysql-snapshot', doc: makeDoc(['n1']) },
    ]);

    expect(selected.source).toBe('redis-snapshot-v2');
    expect(selected.blockedEmptyCandidate).toBe(false);
  });

  test('builds Yjs doc from CanvasEntity content without storing id inside payload', () => {
    const doc = docFromCanvasEntityContent(JSON.stringify({
      nodes: [{ id: 'n1', type: 'image', data: { title: 'a' } }],
      edges: [{ id: 'e1', source: 'n1', target: 'n1' }],
    }));

    expect(doc?.getMap<any>('nodes').size).toBe(1);
    expect(doc?.getMap<any>('nodes').get('n1').id).toBeUndefined();
    expect(doc?.getMap<any>('edges').size).toBe(1);
  });
});

describe('HocuspocusGateway authority warmup', () => {
  const originalEnv = process.env.CANVAS_SYNC_USE_REDIS;

  beforeEach(() => {
    process.env.CANVAS_SYNC_USE_REDIS = 'true';
  });

  afterEach(() => {
    jest.dontMock('@hocuspocus/server');
    jest.dontMock('./canvasAuditLogger');
    process.env.CANVAS_SYNC_USE_REDIS = originalEnv;
  });

  test('warms Redis snapshot from CanvasEntity content when Redis and MySQL snapshots are empty', async () => {
    let serverOptions: any = null;
    jest.doMock('@hocuspocus/server', () => ({
      Hocuspocus: class {
        documents = new Map();
        constructor(options: any) {
          serverOptions = options;
        }
        handleConnection = jest.fn();
      },
    }));
    jest.doMock('./canvasAuditLogger', () => ({
      CanvasAuditLogger: { write: jest.fn() },
    }));

    const { HocuspocusGateway } = await import('./hocuspocus.gateway');
    const redisSync = {
      setState: jest.fn().mockResolvedValue(undefined),
      getSnapshotV2: jest.fn().mockResolvedValue(null),
      getLatestState: jest.fn().mockResolvedValue(null),
      getMeta: jest.fn().mockResolvedValue({ last_stream_id: '0-0' }),
      rangeUpdates: jest.fn().mockResolvedValue([]),
      trimUpdates: jest.fn().mockResolvedValue(undefined),
      setSnapshotV2: jest.fn().mockResolvedValue(undefined),
    };
    const snapshotQuery = {
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    const checkTokenAuth = jest.fn().mockResolvedValue(true);
    const gateway = new HocuspocusGateway(
      { httpAdapter: { getHttpServer: () => ({ on: jest.fn() }) } } as any,
      {
        findOne: jest.fn().mockResolvedValue({
          canvasId: 'canvas-1',
          userId: 12,
          content: JSON.stringify({
            nodes: [{ id: 'n1', type: 'image', data: { title: 'legacy' } }],
            edges: [],
          }),
        }),
      } as any,
      { createQueryBuilder: jest.fn(() => snapshotQuery) } as any,
      {} as any,
      {} as any,
      {} as any,
      redisSync as any,
      {} as any,
      {} as any,
      { checkTokenAuth } as any,
      {} as any,
    );

    await gateway.onModuleInit();
    const originalSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'canvas-session-test';
    try {
      const token = sign({ id: 12 }, process.env.JWT_SECRET, { expiresIn: 60 });
      await expect(serverOptions.onAuthenticate({ documentName: 'canvas-1' })).rejects.toThrow();
      const context = await serverOptions.onAuthenticate({ documentName: 'canvas-1', token });
      expect(context.userId).toBe(12);
      await expect(serverOptions.beforeHandleMessage({ context })).resolves.toBeUndefined();
      checkTokenAuth.mockRejectedValueOnce(new Error('expired'));
      await expect(serverOptions.beforeHandleMessage({ context })).rejects.toThrow();
    } finally {
      if (originalSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = originalSecret;
    }
    const doc = await serverOptions.onLoadDocument({ documentName: 'canvas-1' });

    expect((doc as Y.Doc).getMap<any>('nodes').size).toBe(1);
    expect(redisSync.setSnapshotV2).toHaveBeenCalledTimes(1);
    expect(redisSync.setSnapshotV2.mock.calls[0][0]).toBe('canvas-1');
    expect(typeof redisSync.setSnapshotV2.mock.calls[0][1]).toBe('string');
    expect(redisSync.setSnapshotV2.mock.calls[0][1].length).toBeGreaterThan(0);
  });
});
