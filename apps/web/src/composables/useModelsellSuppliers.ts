import { computed, readonly, ref, watch, type ComputedRef, type InjectionKey } from 'vue'
import { fetchModelsellSuppliers, selectModelsellSupplier, type ModelsellSupplierCatalog, type ModelsellRoutingStrategy } from '@/api/modelsell'
import { useAuthStore } from '@/store'
import { useModelsellMode } from './useModelsellMode'

export const modelsellSupplierEditableKey: InjectionKey<ComputedRef<boolean>> = Symbol('modelsellSupplierEditable')

const catalog = ref<(ModelsellSupplierCatalog & { binding: string }) | null>(null)
const loading = ref(false)
const switchingBinding = ref('')
const error = ref('')
let sessionToken: string | undefined
let pendingLoad: { binding: string; promise: Promise<void> } | null = null

export function isModelsellSupplierSwitching() {
  return Boolean(switchingBinding.value)
}

export function useModelsellSuppliers() {
  const auth = useAuthStore()
  const { status, applyStatus, loadModelsellMode, resetModelsellMode } = useModelsellMode()
  const binding = computed(() => {
    const current = status.value
    return auth.token && current?.supplierSelectionSupported
      ? JSON.stringify([auth.token, current.baseUrl, current.managementWorkspaceId, current.maskedApiKey])
      : ''
  })
  const currentCatalog = computed(() => catalog.value?.binding === binding.value ? catalog.value : null)
  const switching = computed(() => Boolean(binding.value && switchingBinding.value === binding.value))

  watch(() => auth.token, token => {
    if (sessionToken === token) return
    sessionToken = token
    catalog.value = null
    pendingLoad = null
    loading.value = false
    switchingBinding.value = ''
    error.value = ''
    resetModelsellMode()
    if (token) void loadModelsellMode().catch(() => {})
  }, { immediate: true, flush: 'sync' })

  async function loadSuppliers(force = false) {
    if (!status.value) {
      try { await loadModelsellMode() }
      catch { error.value = '模型配置加载失败，请刷新后重试'; return }
    }
    const currentBinding = binding.value
    if (!currentBinding) return
    if (pendingLoad?.binding === currentBinding) return pendingLoad.promise
    if (!force && currentCatalog.value) return
    loading.value = true
    error.value = ''
    const promise = fetchModelsellSuppliers().then(response => {
      if (binding.value !== currentBinding) return
      catalog.value = { binding: currentBinding, ...response.data }
    }).catch(cause => {
      if (binding.value === currentBinding) {
        catalog.value = null
        error.value = cause?.message || '供应商列表加载失败，请重试'
      }
    }).finally(() => {
      if (pendingLoad?.promise === promise) {
        pendingLoad = null
        loading.value = false
      }
    })
    pendingLoad = { binding: currentBinding, promise }
    return promise
  }

  async function selectSupplier(group: string, routingStrategy?: ModelsellRoutingStrategy) {
    const currentBinding = binding.value
    if (switching.value || !currentBinding || !currentCatalog.value?.suppliers.some(item => item.group === group)) return false
    if (routingStrategy && (group !== 'auto' || !currentCatalog.value.routingStrategies?.some(item => item.strategy === routingStrategy))) return false
    if (currentCatalog.value.selectedGroup === group && (currentCatalog.value.selectedRoutingStrategy || '') === (routingStrategy || '')) return true
    switchingBinding.value = currentBinding
    error.value = ''
    try {
      const response = await (routingStrategy ? selectModelsellSupplier(group, routingStrategy) : selectModelsellSupplier(group))
      if (binding.value !== currentBinding) return false
      applyStatus(response.data)
      if (catalog.value?.binding === currentBinding) {
        catalog.value.selectedGroup = response.data.supplierGroup || ''
        catalog.value.selectedRoutingStrategy = response.data.supplierRoutingStrategy || ''
      }
      return true
    } catch (cause: any) {
      // The remote write may have succeeded before the response was lost.
      // Always recover the authoritative selection before another change.
      if (binding.value === currentBinding) {
        await loadSuppliers(true)
        if (binding.value === currentBinding) error.value = `切换结果未确认，请核对当前供应商后重试${cause?.message ? `：${cause.message}` : ''}`
      }
      return false
    } finally {
      if (switchingBinding.value === currentBinding) switchingBinding.value = ''
    }
  }

  return {
    status, loadModelsellMode, loadSuppliers, selectSupplier,
    suppliers: computed(() => currentCatalog.value?.suppliers || []),
    selectedGroup: computed(() => currentCatalog.value?.selectedGroup || ''),
    selectedRoutingStrategy: computed(() => currentCatalog.value?.selectedRoutingStrategy || ''),
    routingStrategies: computed(() => currentCatalog.value?.routingStrategies || []),
    loaded: computed(() => Boolean(currentCatalog.value)),
    loading: readonly(loading), switching: readonly(switching), error: readonly(error),
  }
}
