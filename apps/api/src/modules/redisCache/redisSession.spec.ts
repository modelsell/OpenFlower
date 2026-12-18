import { sign } from 'jsonwebtoken';
import { RedisCacheService } from './redisCache.service';

describe('Redis login sessions', () => {
  function makeSession(role: string) {
    const tokens = new Map<string, string>();
    const client = {
      get: jest.fn(async (key: string) => tokens.get(key) ?? null),
      set: jest.fn(async (key: string, token: string, _ttl: { EX: number }) => tokens.set(key, token)),
    };
    return { tokens, client, sessions: new RedisCacheService(client as any, { getRepository: () => ({ findOne: async () => ({ id: 14, role, status: 1, sessionVersion: 0 }) }) } as any) };
  }

  it.each(['user', 'admin', 'super'])('only accepts the registered session for %s', async role => {
    const { tokens, client, sessions } = makeSession(role);
    const req = { user: { id: 14, role } };
    const first = sign({ id: 14, role, jti: 'first' }, 'unit-test', { expiresIn: 100 });
    const second = sign({ id: 14, role, jti: 'second' }, 'unit-test', { expiresIn: 100 });
    await expect(sessions.checkTokenAuth(first, req)).rejects.toThrow();
    expect(client.set).not.toHaveBeenCalled();
    await sessions.saveToken(14, first);
    expect(client.set.mock.calls[0][2].EX).toBeGreaterThan(0);
    await expect(sessions.checkTokenAuth(first, req)).resolves.toBe(true);
    await sessions.saveToken(14, second);
    await expect(sessions.checkTokenAuth(first, req)).rejects.toThrow();
    await expect(sessions.checkTokenAuth(second, req)).resolves.toBe(true);
    tokens.clear();
    await expect(sessions.checkTokenAuth(second, req)).rejects.toThrow();
  });
});
