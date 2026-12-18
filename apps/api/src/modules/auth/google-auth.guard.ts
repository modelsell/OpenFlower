import { googleOAuthEnabled } from '@/config/runtime-security';
import { ExecutionContext, Injectable, ServiceUnavailableException, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { randomBytes, createHash } from 'crypto';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { TurnstileGuard } from './turnstile.guard';

const cookieName = 'openflower_google_state';
const cookiePath = '/api/auth/google';
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const googleCallbackMetadata = Symbol('auth.google.callback');

export const GoogleOAuthCallback = () => SetMetadata(googleCallbackMetadata, true);

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  constructor(
    private readonly sessions: RedisCacheService,
    private readonly turnstileGuard: TurnstileGuard,
    private readonly reflector: Reflector,
  ) { super(); }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!googleOAuthEnabled()) throw new ServiceUnavailableException('Google 登录尚未配置');
    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();
    if (this.reflector.get<boolean>(googleCallbackMetadata, context.getHandler())) {
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const browser = String(req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
      if (!/^[a-f0-9]{64}$/.test(state) || !/^[a-f0-9]{64}$/.test(browser || '')) throw new UnauthorizedException();
      const expected = await this.sessions.getClient().getDel(`google-state:turnstile:${digest(state)}:${digest(browser)}`);
      if (expected !== '1') throw new UnauthorizedException();
      res.clearCookie(cookieName, { path: cookiePath });
    } else {
      // Passport interprets a supplied code as a callback regardless of method.
      if (req.query?.code || req.body?.code || req.query?.error || req.body?.error) throw new UnauthorizedException();
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Referrer-Policy', 'no-referrer');
      if (req.method !== 'POST' && await this.turnstileGuard.requiresVerification('sso_google', req)) return true;
      const state = randomBytes(32).toString('hex');
      const browser = randomBytes(32).toString('hex');
      await this.sessions.getClient().set(`google-state:turnstile:${digest(state)}:${digest(browser)}`, '1', { EX: 300 });
      res.cookie(cookieName, browser, { path: cookiePath, maxAge: 300000, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
      req.googleLoginState = state;
    }
    return !!(await super.canActivate(context));
  }

  getAuthenticateOptions(context: ExecutionContext) {
    return { session: false, state: context.switchToHttp().getRequest().googleLoginState };
  }
}
