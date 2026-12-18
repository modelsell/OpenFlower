import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { NCheckbox } from 'naive-ui'
import Email from '../src/views/login/components/Login/Email.vue'
import { fetchLoginAPI } from '@/api'

vi.mock('@/api', () => ({
  fetchCaptchaImg: vi.fn(async () => ({ data: { code: 'test', svgCode: '' } })),
  fetchLoginAPI: vi.fn(async () => ({ success: true, data: 'session' })),
  fetchRegisterAPI: vi.fn(),
}))
vi.mock('@/store', () => ({
  useAppStore: () => ({ theme: 'light' }),
  useAuthStore: () => ({
    globalConfig: {},
    getUserInfo: vi.fn(),
    setToken: vi.fn(),
    setLoginDialog: vi.fn(),
  }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('naive-ui', async importOriginal => ({
  ...await importOriginal<typeof import('naive-ui')>(),
  useMessage: () => ({ success: vi.fn(), error: vi.fn() }),
}))
vi.mock('../src/views/login/components/Login/Agreement.vue', () => ({
  default: { template: '<div />' },
}))

afterEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  vi.useRealTimers()
})

describe('remembered username', () => {
  it('discards the old password-bearing entry on startup and preserves unrelated storage', async () => {
    localStorage.setItem('remember_account', 'legacy-opaque-value')
    localStorage.setItem('preferences', JSON.stringify({ data: { theme: 'light' }, expire: null }))
    vi.resetModules()
    const { ss, ls } = await import('../src/utils/storage')
    expect(localStorage.getItem('remember_account')).toBeNull()
    expect(ss.get('preferences')).toEqual({ theme: 'light' })
    vi.useFakeTimers()
    ls.set('temporary', 'expires')
    ss.set('retained', 'persists')
    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000)
    expect(ls.get('temporary')).toBeNull()
    expect(ss.get('retained')).toBe('persists')
  })

  it('saves and restores only the opted-in username and forgets it on opt-out', async () => {
    const username = 'test@example.com'
    const password = 'test-only-login-value'
    const render = () => mount(Email, { props: { isCheck: true, allowRegister: false } })
    let wrapper = render()
    try {
      await wrapper.get('input[autocomplete="username"]').setValue(username)
      await wrapper.get('input[autocomplete="current-password"]').setValue(password)
      wrapper.getComponent(NCheckbox).vm.$emit('update:checked', true)
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(fetchLoginAPI).toHaveBeenCalledWith({ username, password })
      const stored = JSON.parse(localStorage.getItem('openflower.rememberedUsername')!)
      expect(stored.data).toBe(username)
      expect(JSON.stringify(localStorage)).not.toContain(password)
      expect(localStorage.getItem('remember_account')).toBeNull()

      wrapper.unmount()
      wrapper = render()
      await flushPromises()
      expect((wrapper.get('input[autocomplete="username"]').element as HTMLInputElement).value).toBe(username)
      const passwordField = wrapper.get('input[autocomplete="current-password"]')
      expect((passwordField.element as HTMLInputElement).value).toBe('')
      await passwordField.setValue(password)
      wrapper.getComponent(NCheckbox).vm.$emit('update:checked', false)
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(fetchLoginAPI).toHaveBeenCalledTimes(2)
      expect(localStorage.getItem('openflower.rememberedUsername')).toBeNull()
    } finally {
      wrapper.unmount()
    }
  })
})
