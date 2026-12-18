import { computed, readonly, ref } from 'vue'
import {
  fetchModelsellCredential,
  setModelsellExecutionMode,
  type ModelsellCredentialStatus,
  type ModelsellExecutionMode,
} from '@/api/modelsell'

const status = ref<ModelsellCredentialStatus | null>(null)
const loading = ref(false)
const switching = ref(false)
let loadPromise: Promise<ModelsellCredentialStatus> | null = null
let loadGeneration = 0

function applyStatus(next: ModelsellCredentialStatus) {
  status.value = next
  return next
}

async function loadModelsellMode(force = false) {
  if (status.value && !force) return status.value
  if (loadPromise) return loadPromise
  loading.value = true
  const generation = loadGeneration
  loadPromise = fetchModelsellCredential()
    .then(response => generation === loadGeneration ? applyStatus(response.data) : response.data)
    .finally(() => {
      if (generation !== loadGeneration) return
      loading.value = false
      loadPromise = null
    })
  return loadPromise
}

async function switchModelsellMode(mode: ModelsellExecutionMode) {
  if (status.value?.executionMode === mode) return status.value
  switching.value = true
  try {
    const response = await setModelsellExecutionMode(mode)
    return applyStatus(response.data)
  } finally {
    switching.value = false
  }
}

function resetModelsellMode() {
  loadGeneration++
  loadPromise = null
  loading.value = false
  status.value = null
}

export function useModelsellMode() {
  return {
    status: readonly(status),
    loading: readonly(loading),
    switching: readonly(switching),
    executionMode: computed(() => status.value?.executionMode || 'platform_subscription'),
    applyStatus,
    loadModelsellMode,
    resetModelsellMode,
    switchModelsellMode,
  }
}
