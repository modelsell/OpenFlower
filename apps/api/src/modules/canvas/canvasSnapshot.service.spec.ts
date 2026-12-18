import * as Y from 'yjs';
import { CanvasSnapshotService } from './canvasSnapshot.service';

describe('CanvasSnapshotService.saveAndTrimFromDoc', () => {
  const oldKeep = process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS;

  afterEach(() => {
    if (oldKeep === undefined) delete process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS;
    else process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS = oldKeep;
  });

  test('inserts snapshot and deletes exceeded ones', async () => {
    delete process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS;
    const inserted: any[] = [];
    const rawCalls: Array<{ sql: string; params: any[] }> = [];

    const snapshotRepo: any = {
      insert: jest.fn().mockImplementation(async (obj: any) => {
        inserted.push(obj);
      }),
      createQueryBuilder: jest.fn().mockImplementation((alias?: string) => {
        return {
          where: jest.fn().mockReturnThis(),
          getCount: jest.fn().mockResolvedValue(60),
        };
      }),
      query: jest.fn().mockImplementation(async (sql: string, params: any[]) => {
        rawCalls.push({ sql, params });
        if (/SELECT id FROM `canvas_snapshots`/i.test(sql)) {
          // return default latest ids to keep
          return Array.from({ length: 10 }).map((_, i) => ({ id: 100 - i }));
        }
        return [];
      }),
    };
    const svc = new CanvasSnapshotService(snapshotRepo);
    const doc = new Y.Doc();
    await svc.saveAndTrimFromDoc('c_test', doc);
    expect(inserted.length).toBe(1);
    expect(Buffer.isBuffer(inserted[0].state)).toBe(true);
    expect(Buffer.isBuffer(inserted[0].stateVector)).toBe(true);
    expect(typeof inserted[0].stateEncoding).toBe('string');
    expect(typeof inserted[0].stateVectorEncoding).toBe('string');
    expect(inserted[0].lastUpdateId).toBe(0);
    // expect delete raw query invoked
    const delRaw = rawCalls.find((c) => /DELETE FROM `canvas_snapshots`/i.test(c.sql));
    expect(!!delRaw).toBe(true);
    expect(delRaw?.params?.[0]).toBe('c_test');
    const selectRaw = rawCalls.find((c) => /SELECT id FROM `canvas_snapshots`/i.test(c.sql));
    expect(selectRaw?.sql).toContain('LIMIT 10');
  });

  test('honors env override for snapshot retention', async () => {
    process.env.CANVAS_MAX_SNAPSHOTS_PER_CANVAS = '7';
    const rawCalls: Array<{ sql: string; params: any[] }> = [];
    const snapshotRepo: any = {
      insert: jest.fn(),
      createQueryBuilder: jest.fn().mockImplementation(() => ({
        where: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(12),
      })),
      query: jest.fn().mockImplementation(async (sql: string, params: any[]) => {
        rawCalls.push({ sql, params });
        if (/SELECT id FROM `canvas_snapshots`/i.test(sql)) {
          return Array.from({ length: 7 }).map((_, i) => ({ id: 100 - i }));
        }
        return [];
      }),
    };

    const svc = new CanvasSnapshotService(snapshotRepo);
    await svc.saveAndTrimFromDoc('c_test', new Y.Doc());

    const selectRaw = rawCalls.find((c) => /SELECT id FROM `canvas_snapshots`/i.test(c.sql));
    expect(selectRaw?.sql).toContain('LIMIT 7');
  });
});

describe('CanvasSnapshotService access', () => {
  test('checks the stored canvas before retrieving any state bytes', async () => {
    const repo = { findOne: jest.fn().mockResolvedValue({ id: 4, canvasId: 'fixture-room' }) };
    const requireMember = jest.fn().mockRejectedValue(new Error('forbidden'));
    await expect(new CanvasSnapshotService(repo as any).getSnapshot(4, requireMember)).rejects.toThrow('forbidden');
    expect(requireMember).toHaveBeenCalledWith('fixture-room');
    expect(repo.findOne).toHaveBeenCalledTimes(1);
    expect(repo.findOne.mock.calls[0][0].select).toEqual({ id: true, canvasId: true });
  });

  test('returns bytes from the authorized canvas and snapshot only', async () => {
    const repo = { findOne: jest.fn().mockResolvedValueOnce({ id: 4, canvasId: 'fixture-room' })
      .mockResolvedValueOnce({ id: 4, canvasId: 'fixture-room', stateEncoding: 'none', state: Buffer.from('fixture') }) };
    const requireMember = jest.fn().mockResolvedValue(undefined);
    const result = await new CanvasSnapshotService(repo as any).getSnapshot(4, requireMember);
    expect(result.state).toBe(Buffer.from('fixture').toString('base64'));
    expect(repo.findOne.mock.calls[1][0].where).toEqual({ id: 4, canvasId: 'fixture-room' });
  });
});
