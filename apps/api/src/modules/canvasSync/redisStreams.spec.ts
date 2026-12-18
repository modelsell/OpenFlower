import { CanvasRedisSync } from './redisStreams';

class FakeRedisClient {
  values = new Map<string, string>();
  lists = new Map<string, string[]>();
  sets = new Map<string, Set<string>>();
  ttl = new Map<string, number>();
  deleted: string[] = [];

  async sAdd(key: string, ...members: string[]) {
    const set = this.sets.get(key) || new Set<string>();
    for (const m of members) set.add(String(m));
    this.sets.set(key, set);
  }
  async sRem(key: string, ...members: string[]) {
    const set = this.sets.get(key);
    if (set) for (const m of members) set.delete(String(m));
  }
  async sMembers(key: string) {
    const set = this.sets.get(key);
    return set ? Array.from(set) : [];
  }
  async set(key: string, value: string) {
    this.values.set(key, value);
  }
  async get(key: string) {
    return this.values.get(key) || null;
  }
  async expire(key: string, ttl: number) {
    this.ttl.set(key, ttl);
  }
  async lPush(key: string, value: string) {
    const arr = this.lists.get(key) || [];
    arr.unshift(value);
    this.lists.set(key, arr);
  }
  async lRange(key: string, start: number, stop: number) {
    const arr = this.lists.get(key) || [];
    const end = stop < 0 ? arr.length : stop + 1;
    return arr.slice(start, end);
  }
  async lTrim(key: string, start: number, stop: number) {
    const arr = this.lists.get(key) || [];
    const end = stop < 0 ? arr.length : stop + 1;
    this.lists.set(key, arr.slice(start, end));
  }
  async del(key: string) {
    this.deleted.push(key);
    this.values.delete(key);
    this.lists.delete(key);
  }
}

class FakeRedisCache {
  client = new FakeRedisClient();
  getClient() {
    return this.client;
  }
  async wishSet(key: string, value: string, ttlSec = 0) {
    await this.client.set(key, value);
    if (ttlSec > 0) await this.client.expire(key, ttlSec);
  }
  async wishGet<T>(key: string) {
    return (await this.client.get(key)) as T;
  }
}

describe('CanvasRedisSync quarantine snapshots', () => {
  test('writes quarantine snapshot with ttl and keeps newest 20 index entries', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    for (let i = 0; i < 22; i++) {
      await sync.setQuarantineSnapshot('room-a', `state-${i}`, { reason: 'test', seq: i }, 604800);
    }

    const entries = await sync.listQuarantineSnapshots('room-a', 25);

    expect(entries).toHaveLength(20);
    expect(entries[0].stateB64).toBe('state-21');
    expect(entries[0].meta.reason).toBe('test');
    expect(redis.client.ttl.get(entries[0].key)).toBe(604800);
    expect(redis.client.lists.get('list:canvas:room-a:quarantine')).toHaveLength(20);
  });
});

describe('CanvasRedisSync room cleanup', () => {
  test('preserves latest snapshot when clearing ephemeral room data', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.setSnapshotV2('room-a', 'latest-state');
    await sync.clearRoom('room-a');

    expect(await sync.getSnapshotV2('room-a')).toBe('latest-state');
    expect(redis.client.deleted).not.toContain('key:canvas:room-a:snapshot:v2');
  });
});

// 注意:listQuarantineSnapshots 返回的 entry.ts 来自写入瞬间的 Date.now(),
// markQuarantineSnapshotConsumed 需用该 ts 作为 quarantineId 才能命中。

describe('CanvasRedisSync markQuarantineSnapshotConsumed', () => {
  test('marks a snapshot consumed and reflects it in listQuarantineSnapshots', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.setQuarantineSnapshot('room-a', 'state-0', { reason: 'r' }, 604800);
    const entries = await sync.listQuarantineSnapshots('room-a', 20);
    expect(entries).toHaveLength(1);
    expect(entries[0].consumed).toBe(false);

    await sync.markQuarantineSnapshotConsumed('room-a', entries[0].ts);

    const consumedKey = 'set:canvas:room-a:quarantine:consumed';
    expect(redis.client.sets.get(consumedKey)?.has(String(entries[0].ts))).toBe(true);
    expect(redis.client.ttl.get(consumedKey)).toBe(604800);

    const after = await sync.listQuarantineSnapshots('room-a', 20);
    expect(after[0].consumed).toBe(true);
  });

  test('is idempotent across repeated calls', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.setQuarantineSnapshot('room-a', 'state-0', { reason: 'r' }, 604800);
    const [{ ts }] = await sync.listQuarantineSnapshots('room-a', 20);

    await sync.markQuarantineSnapshotConsumed('room-a', ts);
    await sync.markQuarantineSnapshotConsumed('room-a', ts);
    await sync.markQuarantineSnapshotConsumed('room-a', ts);

    const consumedKey = 'set:canvas:room-a:quarantine:consumed';
    const members = Array.from(redis.client.sets.get(consumedKey) || []);
    expect(members).toEqual([String(ts)]);

    const after = await sync.listQuarantineSnapshots('room-a', 20);
    expect(after[0].consumed).toBe(true);
  });

  test('no-op on empty quarantineId', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.markQuarantineSnapshotConsumed('room-a', '');
    await sync.markQuarantineSnapshotConsumed('room-a', '   ');

    expect(redis.client.sets.get('set:canvas:room-a:quarantine:consumed')).toBeUndefined();
  });
});

describe('CanvasRedisSync getQuarantineSnapshot', () => {
  test('hits by ts', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.setQuarantineSnapshot('room-a', 'state-0', { reason: 'r' }, 604800);
    const [entry] = await sync.listQuarantineSnapshots('room-a', 20);

    const got = await sync.getQuarantineSnapshot('room-a', entry.ts);
    expect(got).not.toBeNull();
    expect(got?.key).toBe(entry.key);
    expect(got?.ts).toBe(entry.ts);
  });

  test('hits by exact key', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.setQuarantineSnapshot('room-a', 'state-0', { reason: 'r' }, 604800);
    const [entry] = await sync.listQuarantineSnapshots('room-a', 20);

    const got = await sync.getQuarantineSnapshot('room-a', entry.key);
    expect(got).not.toBeNull();
    expect(got?.key).toBe(entry.key);
  });

  test('returns null on miss', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    await sync.setQuarantineSnapshot('room-a', 'state-0', { reason: 'r' }, 604800);

    const got = await sync.getQuarantineSnapshot('room-a', '1700000000000');
    expect(got).toBeNull();
  });

  test('returns null on empty quarantineId', async () => {
    const redis = new FakeRedisCache();
    const sync = new CanvasRedisSync(redis as any);

    expect(await sync.getQuarantineSnapshot('room-a', '')).toBeNull();
    expect(await sync.getQuarantineSnapshot('room-a', '   ')).toBeNull();
  });
});
