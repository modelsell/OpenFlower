import { DataSource, Repository } from 'typeorm';
import * as Y from 'yjs';
import { CanvasRedisConsumer } from './consumer.service';
import { CanvasRedisSync } from './redisStreams';
jest.mock('../canvas/canvas.entity', () => ({ CanvasEntity: class {} }));
jest.mock('../canvas/canvasSnapshot.entity', () => ({ CanvasSnapshotEntity: class {} }));
const { CanvasEntity } = require('../canvas/canvas.entity');
const { CanvasSnapshotEntity } = require('../canvas/canvasSnapshot.entity');

class StubRedis implements Partial<CanvasRedisSync> {
  rooms: string[] = ['roomA'];
  snapshot: string = Buffer.from(Y.encodeStateAsUpdate(new Y.Doc())).toString('base64');
  updates: any[] = [];
  lastStreamId = '';
  setSnapshotV2 = jest.fn(async () => {});
  setMeta = jest.fn(async () => {});
  trimUpdates = jest.fn(async () => {});
  async listRooms() {
    return this.rooms;
  }
  async getMeta() {
    return { version: 0, last_stream_id: this.lastStreamId, updated_at: 0 };
  }
  async getSnapshotV2() {
    return this.snapshot;
  }
  async getLatestState() {
    return null;
  }
  async rangeUpdates() {
    return this.updates;
  }
}

function makeDataSource(runner: any) {
  const ds = new DataSource({ type: 'mysql', database: 'x', entities: [], synchronize: false } as any);
  (ds as any).createQueryRunner = jest.fn(() => runner);
  return ds;
}

function makeRunner() {
  return {
    connect: jest.fn(async () => {}),
    startTransaction: jest.fn(async () => {}),
    commitTransaction: jest.fn(async () => {}),
    rollbackTransaction: jest.fn(async () => {}),
    release: jest.fn(async () => {}),
    manager: {
      insert: jest.fn(async () => {}),
      query: jest.fn(async () => {}),
      findOne: jest.fn(async () => ({ id: 1, canvasId: 'roomA', content: '', version: 1 })),
      save: jest.fn(async () => {}),
    },
  };
}

function makeUpdateB64() {
  const doc = new Y.Doc();
  doc.getMap<any>('nodes').set('nodeA', { type: 'text' });
  return Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64');
}

test('consumer skips mysql and stream acknowledgement when room has no new updates', async () => {
  const runner: any = {
    connect: jest.fn(async () => {}),
    startTransaction: jest.fn(async () => {}),
    commitTransaction: jest.fn(async () => {}),
    rollbackTransaction: jest.fn(async () => {}),
    release: jest.fn(async () => {}),
    manager: {
      insert: jest.fn(async () => {}),
      findOne: jest.fn(async () => ({ id: 1, canvasId: 'roomA', content: '', version: 1 })),
      save: jest.fn(async () => {}),
    },
  };
  const ds = makeDataSource(runner);
  const canvasRepo = { findOne: jest.fn(async () => ({ id: 1 })) } as unknown as Repository<any>;
  const snapRepo = {} as unknown as Repository<any>;
  const redis = new StubRedis();
  const consumer = new CanvasRedisConsumer(redis as any, canvasRepo, snapRepo, ds);
  process.env.CANVAS_SYNC_USE_REDIS = 'true';
  await consumer.syncOnce();

  expect((ds as any).createQueryRunner).not.toHaveBeenCalled();
  expect(redis.setSnapshotV2).not.toHaveBeenCalled();
  expect(redis.setMeta).not.toHaveBeenCalled();
  expect(redis.trimUpdates).not.toHaveBeenCalled();
});

test('consumer skips stream entries already acknowledged by last_stream_id', async () => {
  const runner: any = makeRunner();
  const ds = makeDataSource(runner);
  const canvasRepo = { findOne: jest.fn(async () => ({ id: 1 })) } as unknown as Repository<any>;
  const snapRepo = {} as unknown as Repository<any>;
  const redis = new StubRedis();
  redis.lastStreamId = '1-0';
  redis.updates = [{ id: '1-0', message: { b64: makeUpdateB64() } }];
  const consumer = new CanvasRedisConsumer(redis as any, canvasRepo, snapRepo, ds);
  process.env.CANVAS_SYNC_USE_REDIS = 'true';
  await consumer.syncOnce();

  expect((ds as any).createQueryRunner).not.toHaveBeenCalled();
  expect(redis.setSnapshotV2).not.toHaveBeenCalled();
  expect(redis.setMeta).not.toHaveBeenCalled();
  expect(redis.trimUpdates).not.toHaveBeenCalled();
});

test('consumer transactions commit when room has a new stream update', async () => {
  const runner: any = makeRunner();
  const ds = makeDataSource(runner);
  const canvasRepo = { findOne: jest.fn(async () => ({ id: 1 })) } as unknown as Repository<any>;
  const snapRepo = {} as unknown as Repository<any>;
  const redis = new StubRedis();
  redis.updates = [{ id: '1-0', message: { b64: makeUpdateB64() } }];
  const consumer = new CanvasRedisConsumer(redis as any, canvasRepo, snapRepo, ds);
  process.env.CANVAS_SYNC_USE_REDIS = 'true';
  await consumer.syncOnce();

  expect(runner.startTransaction).toHaveBeenCalled();
  expect(runner.manager.insert).toHaveBeenCalled();
  expect(runner.manager.save).toHaveBeenCalled();
  expect(runner.commitTransaction).toHaveBeenCalled();
  expect(redis.setMeta).toHaveBeenCalledWith('roomA', expect.objectContaining({ last_stream_id: '1-0' }));
  expect(redis.trimUpdates).toHaveBeenCalledWith('roomA');
});
