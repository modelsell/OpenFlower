<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NAlert, NButton, NInput, NPopconfirm, NSpin, NSwitch, useMessage } from 'naive-ui'
import { fetchQueryModelsListAPI } from '@/api/models'
import {
  deleteCustomChatCredential,
  fetchCustomChatCredential,
  saveCustomChatCredential,
  testCustomChatCredential,
  type CustomChatCredentialStatus,
} from '@/api/customChatCredential'

const emit = defineEmits<{
  (event: 'saved', status: CustomChatCredentialStatus): void
}>()

const message = useMessage()
const loading = ref(false)
const saving = ref(false)
const testing = ref(false)
const apiKey = ref('')
const testModel = ref('')
const status = ref<CustomChatCredentialStatus>({ baseUrl: '', enabled: false, hasApiKey: false, maskedApiKey: '', updatedAt: null })
const keyPlaceholder = computed(() => status.value.maskedApiKey || '输入 API Key')

async function load() {
  loading.value = true
  try {
    const [credential, models] = await Promise.all([fetchCustomChatCredential(), fetchQueryModelsListAPI()])
    status.value = credential.data
    const firstType = models.data.modelTypeList?.[0]?.val
    testModel.value = firstType ? models.data.modelMaps?.[firstType]?.[0]?.model || '' : ''
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!status.value.baseUrl.trim()) return message.warning('请填写 API 地址')
  if (!status.value.hasApiKey && !apiKey.value.trim()) return message.warning('请填写 API Key')
  saving.value = true
  try {
    const response = await saveCustomChatCredential({ baseUrl: status.value.baseUrl.trim(), apiKey: apiKey.value.trim() || undefined, enabled: status.value.enabled })
    status.value = response.data
    apiKey.value = ''
    emit('saved', response.data)
    message.success('自定义对话 API 已保存')
  } finally {
    saving.value = false
  }
}

async function test() {
  if (!testModel.value) return message.warning('后台尚未配置对话模型')
  testing.value = true
  try {
    const response = await testCustomChatCredential(testModel.value)
    message.success(`连接成功，耗时 ${response.data.latencyMs} ms`)
  } finally {
    testing.value = false
  }
}

async function remove() {
  const response = await deleteCustomChatCredential()
  status.value = response.data
  apiKey.value = ''
  message.success('自定义 API 已删除')
}

onMounted(load)
</script>

<template>
  <NSpin :show="loading">
    <div class="custom-api-panel">
      <div>
        <div class="title">自定义对话 API</div>
        <div class="help">使用 OpenAI 兼容 API 调用后台展示的对话模型。</div>
      </div>
      <div class="card">
        <label>API 地址</label>
        <NInput v-model:value="status.baseUrl" placeholder="https://api.example.com 或完整 /v1/chat/completions 地址" />
        <span class="help">可填写 API 根地址、/v1 地址或完整 Chat Completions 地址。</span>
        <label>API Key</label>
        <NInput v-model:value="apiKey" type="password" show-password-on="click" :placeholder="keyPlaceholder" autocomplete="new-password" />
        <span class="help">Key 加密保存在服务端，前端只显示末四位。</span>
        <div class="switch-row">
          <div><strong>启用自定义 API</strong><div class="help">开启后，对话只使用你的 API 和 Key。</div></div>
          <NSwitch v-model:value="status.enabled" />
        </div>
      </div>
      <NAlert type="warning" :bordered="false">自定义 API 请求不使用平台 Key，不校验或扣除平台余额，也不会写入平台消费账单。</NAlert>
      <div class="actions">
        <NButton type="primary" :loading="saving" @click="save">保存配置</NButton>
        <NButton :loading="testing" :disabled="!status.enabled || !status.hasApiKey" @click="test">测试连接</NButton>
        <NPopconfirm v-if="status.hasApiKey" @positive-click="remove"><template #trigger><NButton tertiary type="error">删除配置</NButton></template>确认删除自定义 API 配置？</NPopconfirm>
      </div>
    </div>
  </NSpin>
</template>

<style scoped>
.custom-api-panel { min-height: 300px; padding: 20px 16px 12px; display: flex; flex-direction: column; gap: 18px; }
.title { font-size: 18px; font-weight: 650; }
.help { color: var(--n-text-color-3); font-size: 12px; line-height: 1.6; }
.card { display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1px solid var(--n-border-color); border-radius: 12px; }
.card label, .card strong { font-size: 13px; font-weight: 600; }
.switch-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 8px; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
