import { afterEach, describe, expect, it } from 'vitest'
import { isAuthorizedLoginToken, isEmbeddedAuthorizedLoginToken } from '../src/store/modules/auth/loginSource'
import { resolveLayoutHeaderMode } from '../src/layout/headerVisibility'

function token(payload: Record<string, unknown>) {
  return `header.${btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}.signature`
}

describe('navigation follows the current login source and frame context', () => {
  afterEach(() => sessionStorage.clear())

  it('defaults to ordinary navigation for missing, invalid and expired credentials', () => {
    for (const value of [undefined, '', 'bad-token', 'a.!.b', token({ loginSource: 'authorized_site' }), token({ loginSource: 'authorized_site', exp: 1 })])
      expect(isAuthorizedLoginToken(value)).toBe(false)
  })

  it('recognizes a current authorized-site login after a refresh', () => {
    const value = token({ loginSource: 'authorized_site', exp: Date.now() / 1000 + 3600 })
    expect(isAuthorizedLoginToken(value)).toBe(true)
    const restored = JSON.parse(JSON.stringify({ data: value, expire: null })).data
    expect(resolveLayoutHeaderMode('/image', isEmbeddedAuthorizedLoginToken(restored, true))).toBe('account')
    expect(resolveLayoutHeaderMode('/home', isEmbeddedAuthorizedLoginToken(restored, true))).toBe('none')
  })

  it('shows full navigation when an authorized session opens the standalone site', () => {
    const value = token({ loginSource: 'authorized_site', exp: Date.now() / 1000 + 3600 })
    sessionStorage.setItem('openflower_embedded', '1')
    expect(isAuthorizedLoginToken(value)).toBe(true)
    expect(isEmbeddedAuthorizedLoginToken(value)).toBe(false)
    for (const path of ['/home', '/image', '/video', '/projects', '/canvas'])
      expect(resolveLayoutHeaderMode(path, isEmbeddedAuthorizedLoginToken(value, false))).toBe('navigation')
  })

  it('requires a current authorized session before hiding navigation in an iframe', () => {
    const ordinary = token({ id: 7, client: 'modelsell_sso', exp: Date.now() / 1000 + 3600 })
    const expired = token({ loginSource: 'authorized_site', exp: 1 })
    for (const value of [undefined, '', 'bad-token', ordinary, expired]) {
      expect(isEmbeddedAuthorizedLoginToken(value, true)).toBe(false)
      expect(resolveLayoutHeaderMode('/image', isEmbeddedAuthorizedLoginToken(value, true))).toBe('navigation')
    }
  })

  it('does not mistake account origin or stale browser markers for this login source', () => {
    sessionStorage.setItem('openflower_embedded', '1')
    sessionStorage.setItem('openmosaic_embedded', '1')
    const value = token({ client: 'modelsell_sso', exp: Date.now() / 1000 + 3600 })
    expect(isAuthorizedLoginToken(value)).toBe(false)
    expect(resolveLayoutHeaderMode('/image', isAuthorizedLoginToken(value))).toBe('navigation')
  })

  it('restores ordinary navigation after logout or another login replaces the token', () => {
    const authorized = token({ loginSource: 'authorized_site', exp: Date.now() / 1000 + 3600 })
    const ordinary = token({ id: 7, client: 'modelsell_sso', exp: Date.now() / 1000 + 3600 })
    expect([authorized, undefined, ordinary].map(value => resolveLayoutHeaderMode('/video', isEmbeddedAuthorizedLoginToken(value, true))))
      .toEqual(['account', 'navigation', 'navigation'])
  })
})
