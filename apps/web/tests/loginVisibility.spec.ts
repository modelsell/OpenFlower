import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick, reactive, ref } from 'vue'
import ModernLogin from '../src/layout/components/Login/ModernLogin.vue'
import loginBackdrop from '@openflower/ui/home/assets/flower-bloom.jpg'
import LoginPage from '../src/views/login/index.vue'

let authStore: any
const isMobile = ref(false)

vi.mock('@/store', () => ({ useAuthStore: () => authStore }))
vi.mock('@/hooks/useBasicLayout', () => ({ useBasicLayout: () => ({ isMobile }) }))
vi.mock('@/hooks/useIsDark', () => ({ useIsDark: () => ref(false) }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ path: '/login', fullPath: '/login', query: {} }),
}))
vi.mock('@/views/login/components/Login/Email.vue', () => ({
  default: {
    props: ['allowLogin', 'allowRegister'],
    template: '<div data-testid="email-form" :data-login="allowLogin" :data-register="allowRegister" />',
  },
}))
vi.mock('@/views/login/components/Login/Phone.vue', () => ({
  default: {
    props: ['allowLogin', 'allowRegister'],
    template: '<div data-testid="phone-form" :data-login="allowLogin" :data-register="allowRegister" />',
  },
}))
vi.mock('@/views/login/components/Login/InputCode.vue', () => ({
  default: { template: '<button @click="$emit(\'changeLoginType\', \'phoneVerify\')">返回登录</button>' },
}))

const wrappers: VueWrapper[] = []
const render = (component: typeof ModernLogin | typeof LoginPage) => {
  const wrapper = mount(component, {
    global: { stubs: { Modal: { template: '<div><slot /></div>' } } },
  })
  wrappers.push(wrapper)
  return wrapper
}

beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('zh-CN')
  isMobile.value = false
  authStore = reactive({
    globalConfig: {},
    globalConfigLoading: false,
    loginDialog: true,
    isLogin: false,
    setLoginDialog: vi.fn(),
  })
})

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount())
  vi.restoreAllMocks()
})

describe.each([
  ['login dialog', ModernLogin],
  ['login page', LoginPage],
] as const)('%s configuration', (_name, component) => {
  it('hides phone registration and login when both switches are off, selecting email', () => {
    authStore.globalConfig = { phoneLoginStatus: '0', phoneRegisterStatus: '0', emailLoginStatus: '1' }
    const wrapper = render(component)

    expect(wrapper.text()).not.toContain('手机号')
    expect(wrapper.find('[data-testid="phone-form"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="email-form"]').exists()).toBe(true)
  })

  it.each([
    ['1', '0', '手机号登录', 'true', 'false'],
    ['0', '1', '手机号注册', 'false', 'true'],
    [1, 1, '手机号登录', 'true', 'true'],
  ])('honors phone login=%s and register=%s', (login, register, label, allowLogin, allowRegister) => {
    authStore.globalConfig = { phoneLoginStatus: login, phoneRegisterStatus: register }
    const wrapper = render(component)

    expect(wrapper.text()).toContain(label)
    expect(wrapper.get('[data-testid="phone-form"]').attributes()).toMatchObject({
      'data-login': allowLogin,
      'data-register': allowRegister,
    })
    expect(wrapper.find('[data-testid="email-form"]').exists()).toBe(false)
  })

  it('supports email registration without exposing email login', () => {
    authStore.globalConfig = { emailLoginStatus: '0', emailRegisterStatus: '1' }
    const wrapper = render(component)

    expect(wrapper.text()).toContain('邮箱注册')
    expect(wrapper.text()).not.toContain('邮箱登录')
    expect(wrapper.get('[data-testid="email-form"]').attributes()).toMatchObject({
      'data-login': 'false',
      'data-register': 'true',
    })
  })

  it('removes a disabled active phone form and falls back to email when configuration changes', async () => {
    authStore.globalConfig = { phoneLoginStatus: '1' }
    const wrapper = render(component)
    expect(wrapper.find('[data-testid="phone-form"]').exists()).toBe(true)

    authStore.globalConfig = { phoneLoginStatus: '0', phoneRegisterStatus: '0', emailLoginStatus: '1' }
    await nextTick()

    expect(wrapper.text()).not.toContain('手机号')
    expect(wrapper.find('[data-testid="phone-form"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="email-form"]').exists()).toBe(true)
  })

  it('does not show unconfigured methods while loading and selects the available method once loaded', async () => {
    authStore.globalConfigLoading = true
    const wrapper = render(component)
    expect(wrapper.find('[data-testid="phone-form"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="email-form"]').exists()).toBe(false)

    authStore.globalConfig = { emailLoginStatus: '1' }
    authStore.globalConfigLoading = false
    await nextTick()
    expect(wrapper.find('[data-testid="email-form"]').exists()).toBe(true)

    authStore.globalConfig = {}
    await nextTick()
    expect(wrapper.find('[data-testid="email-form"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="phone-form"]').exists()).toBe(false)
  })

  it('ignores a stale WeChat flag and continues offering ModelSell', () => {
    authStore.globalConfig = { wechatRegisterStatus: '1', wechatSilentLoginStatus: '1' }
    const wrapper = render(component)
    expect(wrapper.text()).not.toMatch(/微信|wechat/i)
    expect(wrapper.get('a[data-login-provider="modelsell"]').exists()).toBe(true)
  })

  it('offers ModelSell sign-in even when local login and registration methods are disabled', () => {
    const wrapper = render(component)
    const link = wrapper.get('a[data-login-provider="modelsell"]')
    expect(link.text()).toBe('ModelSell')
    expect(link.attributes('aria-label')).toBe('使用 ModelSell 账号登录')
    expect(link.attributes('href')).toBe('/api/auth/modelsell/start?redirect=%2Fprojects')
    expect(wrapper.text()).not.toContain('暂未开放注册或登录')
  })

  it('offers ModelSell sign-in even when local login and registration methods are disabled', () => {
    const wrapper = render(component)
    const link = wrapper.get('a[data-login-provider="modelsell"]')
    expect(link.text()).toBe('ModelSell')
    expect(link.attributes('aria-label')).toBe('使用 ModelSell 账号登录')
    expect(link.attributes('href')).toBe('/api/auth/modelsell/start?redirect=%2Fprojects')
    expect(wrapper.text()).not.toContain('暂未开放注册或登录')
  })
})

it('uses a bundled login backdrop and only shows a video when explicitly provided', async () => {
  const wrapper = render(ModernLogin)
  expect(wrapper.get('.bg-cover').attributes('style')).toContain(loginBackdrop)
  expect(wrapper.find('video').exists()).toBe(false)
  await wrapper.setProps({ leftVideoSrc: '/intro.mp4', leftVideoPoster: '/poster.jpg' })
  expect(wrapper.get('video').attributes()).toMatchObject({ src: '/intro.mp4', poster: '/poster.jpg' })
})

it.each([false, true])('keeps disabled phone entry hidden for English users on mobile=%s', async (mobile) => {
  isMobile.value = mobile
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US')
  authStore.globalConfig = { emailLoginStatus: '1', phoneLoginStatus: '0', phoneRegisterStatus: '0' }
  const wrapper = render(ModernLogin)
  await nextTick()

  expect(wrapper.text()).toContain('Email Login')
  expect(wrapper.get('a[data-login-provider="modelsell"]').attributes('aria-label')).toBe('Continue with ModelSell')
  expect(wrapper.text()).not.toContain('Phone Login')
  expect(wrapper.find('[data-testid="phone-form"]').exists()).toBe(false)
})
