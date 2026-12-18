import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ reject: null as null | ((error: unknown) => Promise<unknown>), login: vi.fn(), createDouble: vi.fn(fn => fn) }))
vi.mock('axios', () => ({ default: { create: () => ({ interceptors: {
  request: { use: vi.fn() }, response: { use: (_resolve: unknown, reject: typeof mocks.reject) => { mocks.reject = reject } },
} }) } }))
vi.mock('@/store', () => ({ useAuthStore: () => ({ setLoginDialog: mocks.login }), useGlobalStore: () => ({}) }))
vi.mock('../src/utils/wishCommon', () => ({ createDoubleFn: mocks.createDouble }))

import '../src/utils/request/axios'

beforeEach(() => { mocks.login.mockReset() })

describe('supplier authorization errors', () => {
  it.each(['/modelsell/suppliers', '/modelsell/supplier'])('leaves %s authorization recovery to the supplier screen', async (url) => {
    const error = { config: { url }, response: { data: { message: '授权已失效，请重新登录' } } }
    const location = window.location.href
    await expect(mocks.reject!(error)).rejects.toBe(error)
    expect(window.location.href).toBe(location)
    expect(mocks.login).not.toHaveBeenCalled()
  })
})
