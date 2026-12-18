import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ModelsellSuppliers from '../src/components/common/Setting/ModelsellSuppliers.vue'
import { reactive } from 'vue'
import { useModelsellMode } from '../src/composables/useModelsellMode'

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), select: vi.fn(), credential: vi.fn(), auth: {} as any, success: vi.fn() }))
vi.mock('@/api/modelsell', () => ({ fetchModelsellSuppliers: mocks.fetch, selectModelsellSupplier: mocks.select, fetchModelsellCredential: mocks.credential }))
vi.mock('@/store', () => ({ useAuthStore: () => mocks.auth }))
const initialStatus = { baseUrl: 'https://www.modelsell.com', managementWorkspaceId: 9, maskedApiKey: '••••1234', supplierSelectionSupported: true, executionMode: 'modelsell_key' as const, hasApiKey: true, enabled: true, updatedAt: null }
let session = 0
vi.mock('naive-ui', () => ({
  useMessage: () => ({ success: mocks.success }),
  NSpin: { template: '<div><slot /></div>' },
  NAlert: { template: '<div role="alert"><slot /></div>' },
  NButton: { props: ['disabled', 'loading'], template: '<button :disabled="disabled || loading"><slot /></button>' },
  NInput: { props: ['value'], emits: ['update:value'], template: '<input :value="value" @input="$emit(\'update:value\', $event.target.value)" />' },
  NSelect: { props: ['value', 'options', 'disabled'], emits: ['update:value'], template: '<select :value="value" :disabled="disabled" @change="$emit(\'update:value\', $event.target.value)"><option value=""></option><option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option></select>' },
}))

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth = reactive({ token: `settings-test-${++session}` })
  mocks.credential.mockResolvedValue({ data: initialStatus })
  useModelsellMode().applyStatus(initialStatus)
  mocks.fetch.mockResolvedValue({ data: { selectedGroup: 'auto', suppliers: [
    { group: 'auto', description: '自动选择', models: [] },
    { group: 'supplier-a', description: '供应商 A', models: [
      { model: 'text-model', unit: 'USD/1M tokens', input_price: 0.6, output_price: 2.4 },
      { model: 'image-model', unit: 'USD/request', request_price: 0.02 },
      { model: 'video-model', unit: 'dynamic' },
      { model: 'free-model', unit: 'USD/request', request_price: 0 },
    ] },
  ] } })
  mocks.select.mockResolvedValue({ data: { ...initialStatus, supplierGroup: 'supplier-a' } })
})

describe('supplier selection', () => {
  it('previews the account-specific model prices without switching until confirmed', async () => {
    const view = mount(ModelsellSuppliers)
    await flushPromises()
    expect(view.text()).toContain('当前使用：智能路由')
    await view.get('select').setValue('supplier-a')
    expect(view.text()).toContain('输入 $0.6 / 输出 $2.4')
    expect(view.text()).toContain('$0.02')
    expect(view.text()).toContain('按请求参数计价')
    expect(view.text()).toContain('$0')
    expect(mocks.select).not.toHaveBeenCalled()
    await view.findAll('button').find(button => button.text() === '使用此供应商')!.trigger('click')
    await flushPromises()
    expect(mocks.select).toHaveBeenCalledWith('supplier-a')
    expect(useModelsellMode().status.value?.supplierGroup).toBe('supplier-a')
    expect(view.text()).toContain('当前使用：supplier-a')
    view.unmount()
  })

  it('shows an unavailable selection and does not silently select a fallback', async () => {
    mocks.fetch.mockResolvedValueOnce({ data: { selectedGroup: 'revoked-group', suppliers: [{ group: 'auto', description: '自动', models: [] }] } })
    const view = mount(ModelsellSuppliers)
    await flushPromises()
    expect(view.text()).toContain('已不可用，请重新选择')
    expect(view.get('select').element.value).toBe('')
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('fails closed on authorization failure and offers an explicit refresh', async () => {
    mocks.fetch.mockRejectedValueOnce(new Error('请重新授权'))
    const view = mount(ModelsellSuppliers)
    await flushPromises()
    expect(view.text()).toContain('请重新授权')
    expect(view.get('select').attributes('disabled')).toBeDefined()
    await view.findAll('button').find(button => button.text() === '刷新')!.trigger('click')
    await flushPromises()
    expect(view.get('select').findAll('option')).toHaveLength(3)
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('rechecks the authoritative selection if the switch response is lost', async () => {
    mocks.select.mockRejectedValue(new Error('network error'))
    const view = mount(ModelsellSuppliers)
    await flushPromises()
    await view.get('select').setValue('supplier-a')
    await view.findAll('button').find(button => button.text() === '使用此供应商')!.trigger('click')
    await flushPromises()
    expect(mocks.fetch).toHaveBeenCalledTimes(2)
    expect(useModelsellMode().status.value?.supplierGroup).not.toBe('supplier-a')
    expect(view.text()).toContain('切换结果未确认')
    expect(view.text()).toContain('当前使用：智能路由')
    view.unmount()
  })
})
