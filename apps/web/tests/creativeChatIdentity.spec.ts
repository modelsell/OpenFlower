import { describe, expect, it } from 'vitest'
import { resolveCreativeUserId } from '../src/views/creativeChat/identity'

const token = (payload: Record<string, unknown>) =>
  `header.${btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}.signature`
const future = Math.floor(Date.now() / 1000) + 3600

describe('creative chat account identity', () => {
  it('uses the authenticated token account when the profile response omits id', () => {
    expect(resolveCreativeUserId(token({ id: 42, exp: future }))).toBe('42')
  })
  it('keeps the same history for password and embedded SSO logins and token refreshes', () => {
    expect(resolveCreativeUserId(token({ id: 42, exp: future, loginSource: 'authorized_site' }))).toBe('42')
    expect(resolveCreativeUserId(token({ id: 42, exp: future + 3600 }))).toBe('42')
    expect(resolveCreativeUserId(token({ id: 43, exp: future }))).toBe('43')
  })
  it('rejects logged-out, expired, malformed and missing-account tokens', () => {
    for (const value of [
      undefined,
      '',
      'opaque',
      'a.%%%%.b',
      token({ exp: future }),
      token({ id: 0, exp: future }),
      token({ id: -1, exp: future }),
      token({ id: 1.5, exp: future }),
      token({ id: {}, exp: future }),
      token({ id: 42 }),
      token({ id: 42, exp: 1 }),
    ]) {
      expect(resolveCreativeUserId(value)).toBe('')
    }
  })
})
