<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import AudioApi, { type AudioMode } from '@/api/modules/audio'
import apiConfig, { fotmatSetting } from '@/api/modules/config'
import WishIntegral from '@/components/WishIntegral.vue'

const modes: Array<{ label: string; value: AudioMode }> = [
  { label: '文字转语音', value: 'tts' }, { label: '语音转文字', value: 'asr' },
  { label: '音色克隆', value: 'voice_clone' }, { label: '音色设计', value: 'voice_design' },
  { label: '音频对话', value: 'audio_chat' },
]
const rows = ref<any[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const activeMode = ref<AudioMode | ''>('')
const listFields = ['languages', 'voices', 'inputFormats', 'outputFormats', 'sampleRates', 'controls', 'targetModels', 'voiceManagement', 'streamModes']
const defaultCapabilities = () => ({ protocol: '', transport: 'http', endpoint: '', docsUrl: '', languages: [], voices: [], inputFormats: [], outputFormats: [], sampleRates: [], controls: [], targetModels: [], voiceManagement: [], streamModes: [], voiceSource: 'none', voiceLifecycle: 'none', requireCustomVoice: false, supportsInstruction: false, supportsReferenceAudio: false, supportsAsync: false, options: {} })
const form = reactive<any>({ mode: 'tts', model: '', displayName: '', provider: '', icon: '', description: '', price: 0, sort: 0, visible: true, enabled: true, disabledReason: '', capabilities: defaultCapabilities() })
const optionsText = ref('{}')
const otherCapabilitiesText = ref('{}')
const channel = reactive({ audioApiBaseUrl: 'https://www.modelsell.cc', audioApiKey: '', audio_integral_type: 'mjDraw' })
const legacyChannel = reactive({ mimoApiBaseUrl: 'https://api.xiaomimimo.com', mimoApiKey: '' })
const editorFields = new Set([...Object.keys(defaultCapabilities()), 'defaultVoice', 'defaultFormat', 'defaultSampleRate', 'maxDuration', 'maxTextLength', 'textLimitUnit', 'maxUploadMB'])

function reset(row?: any) {
  editingId.value = row?.id || null
  const capabilities: any = { ...defaultCapabilities(), ...(row?.capabilities || {}) }
  for (const key of listFields) capabilities[key] = Array.isArray(capabilities[key]) ? capabilities[key].join(',') : String(capabilities[key] || '')
  optionsText.value = JSON.stringify(capabilities.options || {}, null, 2)
  otherCapabilitiesText.value = JSON.stringify(Object.fromEntries(Object.entries(row?.capabilities || {}).filter(([key]) => !editorFields.has(key))), null, 2)
  Object.assign(form, { mode: row?.mode || activeMode.value || 'tts', model: row?.model || '', displayName: row?.displayName || '', provider: row?.provider || '', icon: row?.icon || '', description: row?.description || '', price: Number(row?.price || 0), sort: Number(row?.sort || 0), visible: row ? !!Number(row.visible) : true, enabled: row ? !!Number(row.enabled) : true, disabledReason: row?.disabledReason || '', capabilities })
}
async function load() {
  loading.value = true
  try { const response: any = await AudioApi.list(activeMode.value || undefined); rows.value = Array.isArray(response) ? response : (response?.data || []) }
  finally { loading.value = false }
}
function openCreate() { reset(); dialogVisible.value = true }
function openEdit(row: any) { reset(row); dialogVisible.value = true }
async function save() {
  if (!form.model.trim() || !form.displayName.trim()) return ElMessage.warning('模型标识和展示名称不能为空')
  let options: any, additional: any
  try {
    options = JSON.parse(optionsText.value || '{}'); additional = JSON.parse(otherCapabilitiesText.value || '{}')
    if (!options || Array.isArray(options) || typeof options !== 'object' || !additional || Array.isArray(additional) || typeof additional !== 'object') throw new Error()
  } catch { return ElMessage.warning('字段选项和扩展能力需为有效的 JSON 对象') }
  const capabilities: any = { ...additional, ...Object.fromEntries(Object.entries(form.capabilities).filter(([key]) => editorFields.has(key))), options }
  for (const key of listFields) capabilities[key] = String(form.capabilities[key] || '').split(',').map(item => item.trim()).filter(Boolean)
  capabilities.sampleRates = capabilities.sampleRates.map(Number).filter((value: number) => Number.isFinite(value) && value > 0)
  const payload = { ...form, model: form.model.trim(), displayName: form.displayName.trim(), visible: form.visible ? 1 : 0, enabled: form.enabled ? 1 : 0, capabilities }
  if (editingId.value) await AudioApi.update({ ...payload, id: editingId.value }); else await AudioApi.create(payload)
  ElMessage.success('保存成功'); dialogVisible.value = false; await load()
}
async function remove(row: any) { await ElMessageBox.confirm(`确认删除「${row.displayName}」？`, '删除确认', { type: 'warning' }); await AudioApi.remove(row.id); ElMessage.success('删除成功'); await load() }
async function loadChannel() {
  const response: any = await apiConfig.queryConfig({ keys: [...Object.keys(channel), ...Object.keys(legacyChannel)] })
  const values = response.data || response
  for (const key of Object.keys(channel)) if (values[key] !== undefined) (channel as Record<string, string>)[key] = String(values[key])
  for (const key of Object.keys(legacyChannel)) if (values[key] !== undefined) (legacyChannel as Record<string, string>)[key] = String(values[key])
}
async function saveChannel() { await apiConfig.setConfig({ settings: fotmatSetting(channel) }); ElMessage.success('音频平台通道已保存'); await loadChannel() }
async function saveLegacyChannel() { await apiConfig.setConfig({ settings: fotmatSetting(legacyChannel) }); ElMessage.success('MiMo 直连通道已保存'); await loadChannel() }
onMounted(() => { load(); loadChannel() })
</script>

<template>
  <div class="audio-models">
    <page-main>
      <div class="toolbar"><div><h2>音频平台通道</h2><p>统一 Modelsell 音频通道；用户启用自有 API 时使用用户凭据，其余用户使用此平台配置。</p></div><el-button type="primary" @click="saveChannel">保存通道</el-button></div>
      <el-form :model="channel" label-width="120px"><el-form-item label="API 地址"><el-input v-model="channel.audioApiBaseUrl" placeholder="https://www.modelsell.cc" /></el-form-item><el-form-item label="API Key"><el-input v-model="channel.audioApiKey" type="password" show-password placeholder="Modelsell API Key" /></el-form-item><el-form-item label="扣费积分类型"><WishIntegral v-model:model="channel.audio_integral_type" /></el-form-item></el-form>
      <el-collapse><el-collapse-item title="已有 MiMo 直连通道" name="legacy"><p class="help">保留原有 MiMo 平台回退配置，可独立调整。</p><el-form :model="legacyChannel" label-width="120px"><el-form-item label="MiMo API 地址"><el-input v-model="legacyChannel.mimoApiBaseUrl" /></el-form-item><el-form-item label="MiMo API Key"><el-input v-model="legacyChannel.mimoApiKey" type="password" show-password /></el-form-item></el-form><el-button @click="saveLegacyChannel">保存 MiMo 通道</el-button></el-collapse-item></el-collapse>
    </page-main>
    <page-main><div class="toolbar"><div><h2>音频模型与操作能力</h2><p>按协议配置表单与调用能力。音色创建和合成模型分开管理，专属音色须绑定目标模型。</p></div><el-button type="primary" @click="openCreate">新增模型</el-button></div><el-radio-group v-model="activeMode" @change="load"><el-radio-button label="">全部</el-radio-button><el-radio-button v-for="item in modes" :key="item.value" :label="item.value">{{ item.label }}</el-radio-button></el-radio-group></page-main>
    <page-main><el-table v-loading="loading" :data="rows" border><el-table-column label="操作" width="110"><template #default="{ row }">{{ modes.find(item => item.value === row.mode)?.label || row.mode }}</template></el-table-column><el-table-column prop="displayName" label="展示名称" min-width="170" /><el-table-column prop="model" label="模型标识" min-width="210" /><el-table-column prop="provider" label="提供方" width="110" /><el-table-column label="协议" min-width="150"><template #default="{ row }">{{ row.capabilities?.protocol || '待配置' }}<small class="protocol-transport">{{ row.capabilities?.transport }}</small></template></el-table-column><el-table-column prop="price" label="单次价格" width="100" /><el-table-column label="状态" width="140"><template #default="{ row }"><el-tag size="small" :type="Number(row.visible) ? 'success' : 'info'">{{ Number(row.visible) ? '展示' : '隐藏' }}</el-tag><el-tag class="ml-1" size="small" :type="Number(row.enabled) ? 'success' : 'danger'">{{ Number(row.enabled) ? '可调用' : '禁用' }}</el-tag></template></el-table-column><el-table-column prop="disabledReason" label="禁用原因" min-width="220" show-overflow-tooltip /><el-table-column label="操作" width="130" fixed="right"><template #default="{ row }"><el-button link type="primary" @click="openEdit(row)">编辑</el-button><el-button link type="danger" @click="remove(row)">删除</el-button></template></el-table-column></el-table></page-main>
    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑音频模型' : '新增音频模型'" width="860px" destroy-on-close>
      <el-form :model="form" label-width="125px">
        <el-row :gutter="16"><el-col :span="12"><el-form-item label="操作" required><el-select v-model="form.mode" style="width:100%"><el-option v-for="item in modes" :key="item.value" :label="item.label" :value="item.value" /></el-select></el-form-item></el-col><el-col :span="12"><el-form-item label="模型标识" required><el-input v-model="form.model" placeholder="精确的供应商模型 ID" /></el-form-item></el-col><el-col :span="12"><el-form-item label="展示名称" required><el-input v-model="form.displayName" /></el-form-item></el-col><el-col :span="12"><el-form-item label="提供方"><el-input v-model="form.provider" /></el-form-item></el-col></el-row>
        <el-form-item label="图标"><el-input v-model="form.icon" placeholder="图片 URL 或 LobeHub 图标标识" /></el-form-item><el-form-item label="模型说明"><el-input v-model="form.description" type="textarea" :rows="2" /></el-form-item>
        <el-row :gutter="16"><el-col :span="8"><el-form-item label="单次价格"><el-input-number v-model="form.price" :min="0" :precision="4" /></el-form-item></el-col><el-col :span="8"><el-form-item label="排序"><el-input-number v-model="form.sort" :min="0" /></el-form-item></el-col><el-col :span="4"><el-form-item label="展示"><el-switch v-model="form.visible" /></el-form-item></el-col><el-col :span="4"><el-form-item label="调用"><el-switch v-model="form.enabled" /></el-form-item></el-col></el-row><el-form-item label="禁用原因"><el-input v-model="form.disabledReason" placeholder="协议或渠道未开放时显示给用户" /></el-form-item>
        <el-divider content-position="left">调用协议</el-divider>
        <el-row :gutter="16"><el-col :span="16"><el-form-item label="协议标识"><el-input v-model="form.capabilities.protocol" placeholder="如 dashscope_qwen_http" /></el-form-item></el-col><el-col :span="8"><el-form-item label="传输"><el-select v-model="form.capabilities.transport"><el-option label="HTTP" value="http" /><el-option label="WebSocket" value="websocket" /></el-select></el-form-item></el-col></el-row><el-form-item label="原生端点"><el-input v-model="form.capabilities.endpoint" /></el-form-item><el-form-item label="文档地址"><el-input v-model="form.capabilities.docsUrl" /></el-form-item>
        <el-divider content-position="left">表单与音色能力</el-divider>
        <el-row :gutter="16"><el-col :span="12"><el-form-item label="音色来源"><el-select v-model="form.capabilities.voiceSource"><el-option label="预置系统音色" value="system" /><el-option label="模型专属音色" value="custom" /><el-option label="参考音频" value="reference" /><el-option label="不需要音色" value="none" /></el-select></el-form-item></el-col><el-col :span="12"><el-form-item label="音色生命周期"><el-select v-model="form.capabilities.voiceLifecycle"><el-option label="预置系统音色" value="system" /><el-option label="可复用供应商音色" value="persistent" /><el-option label="仅本次生成音频" value="generation" /><el-option label="无音色" value="none" /></el-select></el-form-item></el-col></el-row>
        <el-form-item label="可用音色"><el-input v-model="form.capabilities.voices" placeholder="已验证的供应商音色 ID，英文逗号分隔" /></el-form-item><el-form-item label="默认音色"><el-input v-model="form.capabilities.defaultVoice" /></el-form-item><el-form-item label="支持语言"><el-input v-model="form.capabilities.languages" placeholder="使用供应商原生语言值，英文逗号分隔" /></el-form-item><el-form-item label="输入格式"><el-input v-model="form.capabilities.inputFormats" placeholder="mp3,wav,m4a" /></el-form-item><el-form-item label="输出格式"><el-input v-model="form.capabilities.outputFormats" placeholder="供应商支持的输出格式，英文逗号分隔" /></el-form-item><el-form-item label="默认输出格式"><el-input v-model="form.capabilities.defaultFormat" /></el-form-item><el-form-item label="采样率"><el-input v-model="form.capabilities.sampleRates" placeholder="16000,24000,48000" /></el-form-item><el-form-item label="默认采样率"><el-input-number v-model="form.capabilities.defaultSampleRate" :min="0" /></el-form-item>
        <el-row :gutter="16"><el-col :span="12"><el-form-item label="最大文本长度"><el-input-number v-model="form.capabilities.maxTextLength" :min="0" /></el-form-item></el-col><el-col :span="12"><el-form-item label="文本计量"><el-select v-model="form.capabilities.textLimitUnit" clearable><el-option label="字符" value="characters" /><el-option label="Token" value="tokens" /></el-select></el-form-item></el-col><el-col :span="12"><el-form-item label="最大文件 MB"><el-input-number v-model="form.capabilities.maxUploadMB" :min="0" /></el-form-item></el-col><el-col :span="12"><el-form-item label="最大音频秒数"><el-input-number v-model="form.capabilities.maxDuration" :min="0" /></el-form-item></el-col></el-row>
        <el-row :gutter="16"><el-col :span="8"><el-form-item label="必需专属音色"><el-switch v-model="form.capabilities.requireCustomVoice" /></el-form-item></el-col><el-col :span="8"><el-form-item label="风格指令"><el-switch v-model="form.capabilities.supportsInstruction" /></el-form-item></el-col><el-col :span="8"><el-form-item label="参考音频"><el-switch v-model="form.capabilities.supportsReferenceAudio" /></el-form-item></el-col><el-col :span="8"><el-form-item label="异步任务"><el-switch v-model="form.capabilities.supportsAsync" /></el-form-item></el-col></el-row>
        <el-form-item label="合成目标模型"><el-input v-model="form.capabilities.targetModels" type="textarea" :rows="2" placeholder="音色管理服务允许的精确合成模型，英文逗号分隔" /></el-form-item><el-form-item label="音色管理操作"><el-input v-model="form.capabilities.voiceManagement" placeholder="list,query,update,delete" /></el-form-item><el-form-item label="流式协议"><el-input v-model="form.capabilities.streamModes" placeholder="none,sse,websocket" /></el-form-item><el-form-item label="操作控件"><el-input v-model="form.capabilities.controls" type="textarea" :rows="2" placeholder="前台按支持的控件显示：text,voice,language,speed,emotion..." /></el-form-item>
        <el-form-item label="字段选项 JSON"><el-input v-model="optionsText" type="textarea" :rows="8" /><div class="help">每个控件可配置 type、label、default、values、min、max、required、description 与供应商 wirePath。</div></el-form-item><el-form-item label="扩展能力 JSON"><el-input v-model="otherCapabilitiesText" type="textarea" :rows="5" /><div class="help">保留各模型专用字段。修改表单字段时，会保留其余已配置能力。</div></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="save">保存</el-button></template>
    </el-dialog>
  </div>
</template>
<style scoped>.audio-models{padding:12px}.toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px}.toolbar h2{margin:0 0 6px;font-size:18px}.toolbar p,.help{margin:0;color:#909399;font-size:13px;line-height:1.6}.help{margin-top:8px}.protocol-transport{display:block;color:#909399;font-size:11px}.audio-models :deep(.el-select){width:100%}.audio-models :deep(.el-form-item__content){min-width:0}.audio-models :deep(.el-form-item__content > .help){width:100%}</style>
