import { Logger } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { JwtAuthGuard, SessionOnlyAuthGuard } from './jwtAuth.guard';

function makeContext(headers: Record<string, string>) {
  const request: any = {
    originalUrl: '/api/auth/getInfo',
    url: '/api/auth/getInfo',
    headers,
  };
  return {
    request,
    context: {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    },
  };
}

describe('JwtAuthGuard slow diagnostics', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    jest.restoreAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  test('logs slow auth guard timings without exposing bearer token', async () => {
    const token = jwt.sign({ id: 42, role: 'user' }, process.env.JWT_SECRET);
    const redisCacheService = {
      checkTokenAuth: jest.fn(
        () => new Promise((resolve) => setTimeout(resolve, 320)),
      ),
    };
    const guard = new JwtAuthGuard(
      redisCacheService as any,
      { get: jest.fn() } as any,
      { resolveEnabled: jest.fn().mockResolvedValue(null) } as any,
    );
    const warnSpy = jest.spyOn(Logger, 'warn').mockImplementation(() => undefined as any);
    const { context } = makeContext({ authorization: `Bearer ${token}` });

    await guard.canActivate(context as any);

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const [message, contextName] = warnSpy.mock.calls[0];
    expect(contextName).toBe('JwtAuthGuard');
    expect(String(message)).toContain('auth_guard_slow');
    expect(String(message)).toContain('userId=42');
    expect(String(message)).toContain('redisCheckMs=');
    expect(String(message)).not.toContain(token);
    expect(String(message)).not.toContain('Bearer');
  });

  test('lets an authenticated owner repair a rejected provider without enabling a model-call fallback', async () => {
    const token = jwt.sign({ id: 42, role: 'user' }, process.env.JWT_SECRET, { expiresIn: 60 });
    const sessions = { checkTokenAuth: jest.fn().mockResolvedValue(true) };
    const credentials = { resolveEnabled: jest.fn().mockRejectedValue(new Error('provider rejected')) };
    const args = [sessions, {}, credentials] as const;
    const sessionGuard = new SessionOnlyAuthGuard(...args as any as ConstructorParameters<typeof JwtAuthGuard>);
    const { context, request } = makeContext({ authorization: `Bearer ${token}` });
    await expect(sessionGuard.canActivate(context)).resolves.toBe(true);
    expect(sessions.checkTokenAuth).toHaveBeenCalled();
    expect(request.modelsellCredential).toBeNull();
    expect(credentials.resolveEnabled).not.toHaveBeenCalled();
    const modelGuard = new JwtAuthGuard(...args as any as ConstructorParameters<typeof JwtAuthGuard>);
    await expect(modelGuard.canActivate(context)).rejects.toThrow('provider rejected');
    sessions.checkTokenAuth.mockRejectedValue(new Error('session revoked'));
    await expect(sessionGuard.canActivate(context)).rejects.toThrow('session revoked');
  });

  test('rejects requests that only carry a fingerprint header', async () => {
    const redisCacheService = { checkTokenAuth: jest.fn() };
    const guard = new JwtAuthGuard(
      redisCacheService as any,
      { get: jest.fn() } as any,
      { resolveEnabled: jest.fn().mockResolvedValue(null) } as any,
    );
    /* 曾经的认证绕过：无 Authorization 时用客户端 Fingerprint 头当 user.id 签发 visitor token */
    const { context } = makeContext({ fingerprint: '1' });

    await expect(guard.canActivate(context as any)).rejects.toThrow();
    expect(redisCacheService.checkTokenAuth).not.toHaveBeenCalled();
  });
});
