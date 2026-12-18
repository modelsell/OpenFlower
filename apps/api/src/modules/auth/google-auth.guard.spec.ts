import { ServiceUnavailableException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { googleOAuthEnabled } from '@/config/runtime-security';
import { GoogleAuthGuard } from './google-auth.guard';

describe('optional Google OAuth', () => {
  it('requires both credentials before enabling the strategy', () => {
    expect(googleOAuthEnabled({})).toBe(false);
    expect(googleOAuthEnabled({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: ' ' })).toBe(false);
    expect(googleOAuthEnabled({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' })).toBe(true);
  });
  it('returns a service-unavailable error when Google login is disabled', async () => {
    const previous = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;
    try { await expect(new GoogleAuthGuard({} as any, {} as any, new Reflector()).canActivate({} as any)).rejects.toThrow(ServiceUnavailableException); }
    finally { if (previous !== undefined) process.env.GOOGLE_CLIENT_ID = previous; }
  });
});
