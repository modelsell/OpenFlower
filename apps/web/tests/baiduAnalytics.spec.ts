import { describe, expect, it } from 'vitest'
import { resolveBaiduAnalyticsScript } from '../src/utils/baiduAnalytics'

const id = '0123456789abcdef0123456789abcdef'
const url = `https://hm.baidu.com/hm.js?${id}`

describe('Baidu analytics configuration', () => {
  it('supports the deployed installation snippet and plain tracking IDs', () => {
    const snippet = `<script>var hm = document.createElement("script"); hm.src = "${url}";</script>`
    expect(resolveBaiduAnalyticsScript(snippet)).toBe(url)
    expect(resolveBaiduAnalyticsScript(id)).toBe(url)
  })

  it('uses only the configured tracking ID on the fixed analytics origin', () => {
    expect(resolveBaiduAnalyticsScript(`https://other.example/hm.js?${id}`)).toBeUndefined()
    expect(resolveBaiduAnalyticsScript(`${url}&extra=1`)).toBeUndefined()
    expect(resolveBaiduAnalyticsScript('disabled')).toBeUndefined()
    expect(resolveBaiduAnalyticsScript(undefined)).toBeUndefined()
  })

  it('does not load the shared demo tracking ID from existing installations', () => {
    const demoId = 'cb8c9a3bcadbc200e950b05f9c61a385'
    expect(resolveBaiduAnalyticsScript(demoId)).toBeUndefined()
    expect(resolveBaiduAnalyticsScript(`"https://hm.baidu.com/hm.js?${demoId}"`)).toBeUndefined()
  })
})
