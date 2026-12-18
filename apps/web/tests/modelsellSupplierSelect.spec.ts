import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { computed, reactive } from 'vue'
import ModelsellSupplierSelect from '../src/components/creation/ModelsellSupplierSelect.vue'
import CreationModelSelect from '../src/components/creation/CreationModelSelect.vue'
import { isModelsellSupplierSwitching, modelsellSupplierEditableKey } from '../src/composables/useModelsellSuppliers'
import { useModelsellMode } from '../src/composables/useModelsellMode'

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), select: vi.fn(), credential: vi.fn(), success: vi.fn(), auth: {} as any }))
vi.mock('@/api/modelsell', () => ({ fetchModelsellSuppliers: mocks.fetch, selectModelsellSupplier: mocks.select, fetchModelsellCredential: mocks.credential }))
vi.mock('@/store', () => ({ useAuthStore: () => mocks.auth }))
vi.mock('@/locales', () => ({ t: (key: string) => key }))
vi.mock('naive-ui', () => ({
  useMessage: () => ({ success: mocks.success }),
  NButton: { props: ['disabled'], template: '<button :disabled="disabled"><slot /></button>' },
  NTooltip: { template: '<div><slot /></div>' },
  NSelect: { name: 'NSelect', props: ['value', 'options', 'disabled', 'placeholder', 'fallbackOption'], computed: { flatOptions() { return this.options.flatMap(option => option.type === 'group' ? option.children : [option]) } }, emits: ['update:value'], template: '<select :value="value" :disabled="disabled" @change="$emit(\'update:value\', flatOptions.find(option => String(option.value) === $event.target.value)?.value)"><option value=""></option><option v-for="option in flatOptions" :key="option.value" :value="option.value">{{ option.label }}</option></select>' },
}))

const status = { baseUrl: 'https://www.modelsell.com', managementWorkspaceId: 9, maskedApiKey: '••••1234', supplierSelectionSupported: true, executionMode: 'modelsell_key' as const, hasApiKey: true, enabled: true, updatedAt: null }
const catalog = { selectedGroup: 'auto', suppliers: [
  { group: 'auto', description: '自动选择', models: [] },
  { group: 'supplier-a', description: '供应商 A', models: [{ model: 'text-model', unit: 'dynamic' }] },
  { group: 'supplier-b', description: '供应商 B', models: [{ model: 'image-model', unit: 'dynamic' }] },
  { group: 'supplier-c', description: '供应商 C', models: [{ model: 'text-model-pro', unit: 'dynamic' }] },
] }
let session = 0
beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth = reactive({ token: `inline-test-${++session}` })
  useModelsellMode().resetModelsellMode()
  mocks.credential.mockResolvedValue({ data: { ...status } })
  mocks.fetch.mockResolvedValue({ data: structuredClone(catalog) })
  mocks.select.mockResolvedValue({ data: { ...status, supplierGroup: 'supplier-a' } })
})

describe('supplier selection for the current model', () => {
  it('switches the bound Key immediately and updates every mounted selector after confirmation', async () => {
    const first = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    const second = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(mocks.fetch).toHaveBeenCalledTimes(1)
    expect(mocks.select).not.toHaveBeenCalled()
    let confirm!: (value: any) => void
    mocks.select.mockReturnValueOnce(new Promise(resolve => { confirm = resolve }))
    await first.get('select').setValue('supplier-a')
    expect(mocks.select).toHaveBeenCalledExactlyOnceWith('supplier-a')
    expect(first.get('select').attributes('disabled')).toBeDefined()
    expect(second.get('select').attributes('disabled')).toBeDefined()
    expect(isModelsellSupplierSwitching()).toBe(true)
    expect(mocks.success).not.toHaveBeenCalled()
    confirm({ data: { ...status, supplierGroup: 'supplier-a' } })
    await flushPromises()
    expect(first.get('select').element.value).toBe('supplier-a')
    expect(second.get('select').element.value).toBe('supplier-a')
    expect(mocks.success).toHaveBeenCalledOnce()
    expect(isModelsellSupplierSwitching()).toBe(false)
    first.unmount()
    second.unmount()
  })

  it('recovers the actual supplier when the switch response is lost', async () => {
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    mocks.select.mockRejectedValueOnce(new Error('network error'))
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, selectedGroup: 'supplier-a' } })
    await view.get('select').setValue('supplier-a')
    await flushPromises()
    expect(mocks.fetch).toHaveBeenCalledTimes(2)
    expect(view.get('select').element.value).toBe('supplier-a')
    expect(view.get('[role="alert"]').text()).toContain('切换结果未确认')
    expect(mocks.success).not.toHaveBeenCalled()
    view.unmount()
  })

  it('requires an SSO management grant and hides the selector in platform mode', async () => {
    mocks.credential.mockResolvedValueOnce({ data: { ...status, supplierSelectionSupported: false, supplierAuthorizationRequired: true } })
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(view.find('select').exists()).toBe(false)
    expect(view.text()).toContain('重新通过 ModelSell 授权登录')
    expect(mocks.fetch).not.toHaveBeenCalled()
    useModelsellMode().applyStatus({ ...status, executionMode: 'platform_subscription', enabled: false })
    await flushPromises()
    expect(view.find('.model-supplier').exists()).toBe(false)
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('does not request account credentials for anonymous visitors', async () => {
    mocks.auth.token = undefined
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(view.find('.model-supplier').exists()).toBe(false)
    expect(mocks.credential).not.toHaveBeenCalled()
    expect(mocks.fetch).not.toHaveBeenCalled()
    view.unmount()
  })

  it('does not change a collaborator’s personal Key in a shared canvas', async () => {
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' }, global: { provide: { [modelsellSupplierEditableKey as symbol]: computed(() => false) } } })
    await flushPromises()
    expect(view.text()).toContain('所有者的供应商配置')
    expect(view.find('select').exists()).toBe(false)
    expect(mocks.fetch).not.toHaveBeenCalled()
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('discards an old account’s in-flight selection after the session changes', async () => {
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    let confirm!: (value: any) => void
    mocks.select.mockReturnValueOnce(new Promise(resolve => { confirm = resolve }))
    await view.get('select').setValue('supplier-a')
    mocks.credential.mockResolvedValueOnce({ data: { ...status, managementWorkspaceId: 12 } })
    mocks.auth.token = 'another-account'
    await flushPromises()
    confirm({ data: { ...status, supplierGroup: 'supplier-a' } })
    await flushPromises()
    expect(useModelsellMode().status.value?.managementWorkspaceId).toBe(12)
    expect(view.get('select').element.value).toBe('auto')
    expect(mocks.success).not.toHaveBeenCalled()
    view.unmount()
  })

  it('ignores a previous account’s credential response after switching accounts', async () => {
    let finishOldRequest!: (value: any) => void
    mocks.credential.mockReturnValueOnce(new Promise(resolve => { finishOldRequest = resolve }))
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    mocks.credential.mockResolvedValueOnce({ data: { ...status, managementWorkspaceId: 12 } })
    mocks.auth.token = 'new-credential-account'
    await flushPromises()
    finishOldRequest({ data: status })
    await flushPromises()
    expect(useModelsellMode().status.value?.managementWorkspaceId).toBe(12)
    expect(view.get('select').element.value).toBe('auto')
    view.unmount()
  })

  it('only offers suppliers listing the exact model, plus automatic routing', async () => {
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(view.get('select').findAll('option').map(option => option.element.value)).toEqual(['', 'auto', 'supplier-a'])
    expect(view.text()).not.toContain('供应商 B')
    expect(view.text()).not.toContain('供应商 C')
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('updates options after a model change without silently changing the Key supplier', async () => {
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, selectedGroup: 'supplier-a' } })
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(view.get('select').element.value).toBe('supplier-a')
    await view.setProps({ model: 'image-model' })
    expect(view.get('select').findAll('option').map(option => option.element.value)).toEqual(['', 'auto', 'supplier-b'])
    expect(view.get('select').element.value).toBe('')
    expect(view.get('[role="alert"]').text()).toContain('当前供应商不支持此模型')
    expect(mocks.select).not.toHaveBeenCalled()
    expect(mocks.fetch).toHaveBeenCalledTimes(1)
    mocks.select.mockResolvedValueOnce({ data: { ...status, supplierGroup: 'supplier-b' } })
    await view.get('select').setValue('supplier-b')
    await flushPromises()
    expect(mocks.select).toHaveBeenCalledExactlyOnceWith('supplier-b')
    expect(view.get('select').element.value).toBe('supplier-b')
    view.unmount()
  })

  it('keeps each mounted selector filtered independently when the shared supplier changes', async () => {
    const text = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    const image = mount(ModelsellSupplierSelect, { props: { model: 'image-model' } })
    await flushPromises()
    await text.get('select').setValue('supplier-a')
    await flushPromises()
    expect(text.get('select').element.value).toBe('supplier-a')
    expect(image.get('select').element.value).toBe('')
    expect(image.get('select').findAll('option').map(option => option.element.value)).toEqual(['', 'auto', 'supplier-b'])
    expect(mocks.fetch).toHaveBeenCalledTimes(1)
    text.unmount()
    image.unmount()
  })

  it.each([undefined, '', null])('requires a selected model instead of showing every supplier: %s', async model => {
    const view = mount(ModelsellSupplierSelect, { props: { model } })
    await flushPromises()
    expect(view.get('select').attributes('disabled')).toBeDefined()
    expect(view.getComponent({ name: 'NSelect' }).props('options')).toEqual([])
    expect(view.getComponent({ name: 'NSelect' }).props('placeholder')).toBe('请先选择模型')
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('disables selection when no supplier supports the model, including auto routing', async () => {
    const view = mount(ModelsellSupplierSelect, { props: { model: 'unknown-model' } })
    await flushPromises()
    expect(view.get('select').attributes('disabled')).toBeDefined()
    expect(view.getComponent({ name: 'NSelect' }).props('options')).toEqual([])
    expect(view.getComponent({ name: 'NSelect' }).props('placeholder')).toBe('当前模型暂无可用供应商')
    view.getComponent({ name: 'NSelect' }).vm.$emit('update:value', 'auto')
    await flushPromises()
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('ignores a stale supplier option after switching to another model', async () => {
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    await view.setProps({ model: 'image-model' })
    view.getComponent({ name: 'NSelect' }).vm.$emit('update:value', 'supplier-a')
    await flushPromises()
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('uses the creation model identifier rather than its display name', async () => {
    const view = mount(CreationModelSelect, { props: {
      modelValue: 'text-model',
      options: [{ label: '模型显示名称', value: 'text-model' }, { label: '图片模型', value: 'image-model' }],
    } })
    await flushPromises()
    expect(view.getComponent(ModelsellSupplierSelect).get('select').findAll('option').map(option => option.element.value)).toEqual(['', 'auto', 'supplier-a'])
    await view.setProps({ modelValue: 'image-model' })
    expect(view.getComponent(ModelsellSupplierSelect).get('select').findAll('option').map(option => option.element.value)).toEqual(['', 'auto', 'supplier-b'])
    view.unmount()
  })

  it('resolves version-only model choices to the supplier catalog model', async () => {
    mocks.fetch.mockResolvedValueOnce({ data: { selectedGroup: 'auto', suppliers: [
      { group: 'auto', models: [] },
      { group: 'music-provider', models: [{ model: 'suno_music', unit: 'dynamic' }] },
      { group: 'text-provider', models: [{ model: 'text-model', unit: 'dynamic' }] },
    ] } })
    const view = mount(CreationModelSelect, { props: {
      modelValue: 'v4.5',
      options: [{ label: 'Suno v4.5', value: 'v4.5', supplierModel: 'suno_music' }],
    } })
    await flushPromises()
    expect(view.getComponent(ModelsellSupplierSelect).get('select').findAll('option').map(option => option.element.value)).toEqual(['', 'auto', 'music-provider'])
    view.unmount()
  })

  it('switches between four routing strategies while the bound group remains auto', async () => {
    const strategies = [
      { strategy: 'smart_auto', name: '智能自动', description: '平衡价格、速度和成功率' },
      { strategy: 'price_first', name: '价格优先', description: '优先低成本' },
      { strategy: 'speed_first', name: '速度优先', description: '优先低延迟' },
      { strategy: 'success_first', name: '成功率优先', description: '优先高成功率' },
    ]
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, selectedRoutingStrategy: 'smart_auto', routingStrategies: strategies } })
    const first = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    const second = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(first.get('select').findAll('option').map(o => o.element.value)).toEqual(['', '0', '1', '2', '3', 'supplier-a'])
    expect(first.get('select').element.value).toBe('0')
    mocks.select.mockResolvedValueOnce({ data: { ...status, supplierGroup: 'auto', supplierRoutingStrategy: 'price_first' } })
    await first.get('select').setValue('1')
    await flushPromises()
    expect(mocks.select).toHaveBeenCalledExactlyOnceWith('auto', 'price_first')
    expect(second.get('select').element.value).toBe('1')
    mocks.select.mockResolvedValueOnce({ data: { ...status, supplierGroup: 'supplier-a', supplierRoutingStrategy: '' } })
    await second.get('select').setValue('supplier-a')
    await flushPromises()
    expect(first.get('select').element.value).toBe('supplier-a')
    expect(mocks.select).toHaveBeenLastCalledWith('supplier-a')
    first.unmount()
    second.unmount()
  })

  it('keeps legacy auto keys unchanged until an explicit strategy choice', async () => {
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, routingStrategies: [{ strategy: 'smart_auto', name: '智能自动', description: '综合平衡' }] } })
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    const select = view.getComponent({ name: 'NSelect' })
    expect(select.props('value')).toBe('auto')
    expect(select.props('fallbackOption')('auto').label).toBe('智能路由')
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

  it('recovers the authoritative routing strategy when its write response is lost', async () => {
    const routingStrategies = [{ strategy: 'smart_auto', name: '智能自动', description: '综合平衡' }, { strategy: 'speed_first', name: '速度优先', description: '优先响应速度' }]
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, selectedRoutingStrategy: 'smart_auto', routingStrategies } })
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    mocks.select.mockRejectedValueOnce(new Error('network error'))
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, selectedRoutingStrategy: 'speed_first', routingStrategies } })
    await view.get('select').setValue('1')
    await flushPromises()
    expect(view.get('select').element.value).toBe('1')
    expect(view.get('[role="alert"]').text()).toContain('切换结果未确认')
    expect(mocks.success).not.toHaveBeenCalled()
    view.unmount()
  })

  it('restores a remotely saved routing strategy and filters it out for an unsupported model', async () => {
    mocks.fetch.mockResolvedValueOnce({ data: { ...catalog, selectedRoutingStrategy: 'success_first', routingStrategies: [{ strategy: 'success_first', name: '成功率优先', description: '优先高成功率' }] } })
    const view = mount(ModelsellSupplierSelect, { props: { model: 'text-model' } })
    await flushPromises()
    expect(view.get('select').element.value).toBe('0')
    await view.setProps({ model: 'unknown-model' })
    view.getComponent({ name: 'NSelect' }).vm.$emit('update:value', 0)
    await flushPromises()
    expect(view.get('select').attributes('disabled')).toBeDefined()
    expect(mocks.select).not.toHaveBeenCalled()
    view.unmount()
  })

})
