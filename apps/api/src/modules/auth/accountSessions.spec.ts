import { JwtService } from '@nestjs/jwt';
import { UserStatusEnum } from '../../common/constants/user.constant';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { AuthService } from './auth.service';

function fixture() {
  const user = {
    id: 7, username: 'fixture', email: 'fixture@example.invalid', phone: '13800000000',
    role: 'viewer', googleSubject: 'google-subject', emailVerifiedAt: new Date(), sessionVersion: 0, status: UserStatusEnum.ACTIVE, client: 'web', openId: 'payment-only',
  };
  const tokens = new Map<string, string>();
  const cache = new RedisCacheService({
    get: (key: string) => tokens.get(key),
    set: (key: string, value: string) => tokens.set(key, value),
    del: (key: string) => tokens.delete(key),
    getDel: (key: string) => { const value = tokens.get(key); tokens.delete(key); return value; },
    eval: (_script, { keys, arguments: values }) => {
      if (tokens.get(keys[0]) !== values[0]) return 0;
      tokens.delete(keys[0]);
      return 1;
    },
  } as any, { getRepository: () => ({ findOne: async () => user }) } as any);
  const users = { verifyUserCredentials: jest.fn().mockResolvedValue(user), verifyUserByPhone: jest.fn().mockResolvedValue(user),
    savaLoginIp: jest.fn() };
  const jwt = new JwtService({ secret: 'synthetic-session-test-only', signOptions: { expiresIn: '10m' } });
  const svc = new AuthService({} as any, { findOne: async () => user } as any, users as any, jwt, {} as any,
    {} as any, {} as any, cache, { getNamespace: async () => 'fixture' } as any, {} as any);
  const req = { headers: {}, connection: { remoteAddress: '127.0.0.1' }, socket: { remoteAddress: '127.0.0.1' } } as any;
  return { user, tokens, cache, users, jwt, svc, req };
}

describe('captcha display settings', () => {
  it('uses hex theme colors and falls back for unsupported values', async () => {
    const { svc } = fixture();
    const dark = await svc.captcha({ color: '#363f4f' });
    const fallback = await svc.captcha({ color: 'unsupported-color' });

    expect(dark.svgCode).toContain('fill="#363f4f"');
    expect(fallback.svgCode).toContain('fill="#fff"');
    expect(fallback.svgCode).not.toContain('unsupported-color');
  });
});

describe('registered sessions after account authentication', () => {
  it('keeps password, phone password and verified SMS sessions distinct and omits the payer identifier', async () => {
    const { user, tokens, cache, jwt, svc, req } = fixture();
    const first = await svc.login({ username: user.username, password: 'synthetic' }, req);
    const second = await svc.loginByPhone({ phone: user.phone, password: 'synthetic' } as any, req);
    tokens.set('fixture:PHONECODE:' + user.phone, '123456');
    const third = await svc.LoginByPhoneVerify({ phone: user.phone, phoneCode: '123456' } as any, req);
    for (const token of [first, second, third]) {
      expect(jwt.verify(token)).toMatchObject({ id: 7, role: 'viewer', jti: expect.any(String) });
      expect(jwt.verify(token)).not.toHaveProperty('openId');
    }
    expect(jwt.verify(third)).toMatchObject({ phone: user.phone });
    expect(new Set([first, second, third]).size).toBe(3);
    await expect(cache.checkTokenAuth(first, { user })).rejects.toThrow();
    await expect(cache.checkTokenAuth(third, { user })).resolves.toBe(true);
  });

  it('keeps Google sign-in on the one-time cookie handoff', async () => {
    const { user, jwt, svc, req } = fixture();
    const res = { cookie: jest.fn(), setHeader: jest.fn(), redirect: jest.fn() };
    req.user = { subject: user.googleSubject, email: user.email, firstName: 'Test', lastName: 'User' };
    await svc.googleLogin(req, res as any);
    expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('googleSignIn=1'));
    const handle = res.cookie.mock.calls[0][1];
    const token = await svc.exchangeGoogleSession(handle);
    expect(jwt.verify(token)).toMatchObject({ id: user.id, role: 'viewer' });
    expect(jwt.verify(token)).not.toHaveProperty('openId');
    await expect(svc.exchangeGoogleSession(handle)).rejects.toThrow();
  });

  it('does not issue a session to a locked account', async () => {
    const { user, tokens, svc, req } = fixture();
    user.status = UserStatusEnum.LOCKED;
    await expect(svc.login({ username: user.username, password: 'fixture' }, req)).rejects.toThrow();
    expect(tokens.size).toBe(0);
  });
});
