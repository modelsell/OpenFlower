import { describe, expect, it } from 'vitest'
import { createApp, nextTick } from 'vue'
import { safeHtmlDirective, sanitizeHtml } from '@openflower/ui/safe-html'

describe('untrusted rich content', () => {
  it.each([
    '<img src=x onerror="alert(1)">',
    '<svg><g onload="alert(1)"></g></svg>',
    '<a href="javascript:alert(1)">open</a>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
    '<math><mtext><img src=x onerror="alert(1)"></mtext></math>',
  ])('removes active payloads: %s', (payload) => {
    const container = document.createElement('div')
    container.innerHTML = sanitizeHtml(payload)
    expect(container.querySelector('script,iframe,[onerror],[onload],[srcdoc],[href^="javascript:"]')).toBeNull()
  })

  it('keeps Markdown formatting, math and SVG captcha content', () => {
    const html = sanitizeHtml('<p><strong>hello</strong></p><math><mi>x</mi></math><svg><path d="M0 0L1 1"/></svg>')
    expect(html).toContain('<strong>hello</strong>')
    expect(html).toContain('<mi>x</mi>')
    expect(html).toContain('<path')
  })

  it('sanitizes initial rendering and updates through Vue', async () => {
    const host = document.createElement('div')
    const app = createApp({ data: () => ({ html: '<img onerror="bad()"><b>first</b>' }), template: '<div v-safe-html="html" />' })
    app.directive('safe-html', safeHtmlDirective)
    const vm = app.mount(host)
    expect(host.querySelector('[onerror]')).toBeNull()
    vm.html = '<a target="_blank" href="https://example.com">second</a><script>bad()</script>'
    await nextTick()
    expect(host.querySelector('script')).toBeNull()
    expect(host.querySelector('a')?.rel).toBe('noopener noreferrer')
    app.unmount()
  })
})
