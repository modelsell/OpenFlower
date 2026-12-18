import { it, expect } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { NTabs, NTabPane, NTab } from 'naive-ui'
it('renders tab labels with the actual Vue runtime', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(NTabs, { type: 'segment', value: 'email' }, { default: () => [h(NTabPane, { name: 'email', tab: 'Email Login' }, { tab: () => 'Email Login' })] }) })
  app.mount(host)
  await nextTick()
  expect(host.textContent).toContain('Email Login')
  app.unmount(); host.remove()
})
