import { describe, expect, it } from 'vitest'
import { buildModelsellLoginUrl } from '../src/views/login/components/Login/modelsellLogin'

describe('ModelSell sign-in destination', () => {
  it('preserves the pending page including query and hash', () => {
    const url = new URL(buildModelsellLoginUrl('/api', ['/canvas?id=7&mode=edit#node-3', '/home']), 'https://openflower.example')
    expect(url.pathname).toBe('/api/auth/modelsell/start')
    expect(url.searchParams.get('redirect')).toBe('/canvas?id=7&mode=edit#node-3')
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/login?redirect=/image', undefined])('skips an unsafe or looping return path: %s', (pending) => {
    const url = new URL(buildModelsellLoginUrl('/api/', [pending, '/image']), 'https://openflower.example')
    expect(url.searchParams.get('redirect')).toBe('/image')
  })

  it('uses the configured API endpoint and defaults to projects', () => {
    expect(buildModelsellLoginUrl('https://api.example/api/', [])).toBe('https://api.example/api/auth/modelsell/start?redirect=%2Fprojects')
    expect(buildModelsellLoginUrl(undefined, [])).toBe('/api/auth/modelsell/start?redirect=%2Fprojects')
  })
})
