<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { NModal, useMessage } from 'naive-ui'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { useGlobalStoreWithOut } from '@/store'
import { fetchGetMyInviteCodesAPI } from '@/api/user'
import type { ResData } from '@/api/types'
import { SvgIcon } from '@/components/common'
import { t } from '@/locales'

interface Props {
  visible: boolean
}

interface InviteCodeItem {
  code: string
  status: 'active' | 'used'
  usedBy?: string
  usedAt?: string
}

defineProps<Props>()

const { isMobile } = useBasicLayout()
const useGlobalStore = useGlobalStoreWithOut()
const message = useMessage()

// 邀请码相关
const inviteCodes = ref<InviteCodeItem[]>([])
const loading = ref(false)

// 统计数据
const availableCount = computed(() => {
  return inviteCodes.value.filter(c => c.status === 'active').length
})

// 加载邀请码列表（自动生成5个）
async function loadInviteCodes() {
  try {
    loading.value = true
    const res: ResData = await fetchGetMyInviteCodesAPI()

    if (res.data && Array.isArray(res.data)) {
      inviteCodes.value = res.data.map((item: any) => ({
        code: item.code,
        status: item.status === 'used' ? 'used' : 'active',
        usedBy: item.usedBy,
        usedAt: item.usedAt
      }))
    }
  } catch (error) {
    console.error('加载邀请码失败:', error)
    message.error(t('activity.invite.loadFailed'))
  } finally {
    loading.value = false
  }
}

// 复制邀请码
async function copyCode(code: string) {
  try {
    const text = String(code || '')
    if (!text) {
      message.error(t('activity.invite.emptyCode'))
      return
    }

    // 优先使用现代 Clipboard API（更可靠）
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      message.success(t('activity.invite.copied'))
      return
    }

    // 兜底：execCommand（部分环境不支持 clipboard API）
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', 'true')
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    textarea.style.top = '0'
    document.body.appendChild(textarea)
    textarea.select()
    textarea.setSelectionRange(0, textarea.value.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    if (!ok) throw new Error('execCommand(copy) failed')
    message.success(t('activity.invite.copied'))
  } catch (error) {
    console.error('复制失败:', error)
    message.error(t('activity.invite.copyFailed'))
  }
}

// 关闭弹窗
function handleClose() {
  useGlobalStore.updateActivityDialog(false)
}

// 监听弹窗显示状态
watch(() => useGlobalStore.activityDialog, (visible) => {
  if (visible) {
    loadInviteCodes()
  }
})

onMounted(() => {
  if (useGlobalStore.activityDialog) {
    loadInviteCodes()
  }
})
</script>

<template>
  <NModal
    :show="visible"
    class="vault-modal-wrapper"
    :style="{ width: isMobile ? '95vw' : '500px' }"
    :mask-closable="true"
    @update:show="(v: boolean) => !v && handleClose()"
  >
    <div class="vault-modal">
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="handleClose">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M18 6L6 18M6 6l12 12"></path>
        </svg>
      </button>

      <!-- 顶部区域 -->
      <div class="vault-header">
        <div class="vault-icon">
          <SvgIcon icon="solar:gift-linear" class="text-[24px] text-[#edcf83]" />
        </div>
        <div class="vault-title">{{ t('activity.invite.title') }}</div>
        <div class="vault-subtitle">{{ t('activity.invite.description') }}</div>

        <!-- 数据仪表盘 -->
        <div class="stats-row">
          <div class="stat-card">
            <div class="stat-value stat-highlight">{{ availableCount }} / 5</div>
            <div class="stat-label">{{ t('activity.invite.available') }}</div>
          </div>
        </div>
      </div>

      <!-- 邀请码列表 -->
      <div class="vault-body">
        <!-- 加载中 -->
        <div v-if="loading" class="loading-state">
          {{ t('activity.invite.loading') }}
        </div>

        <!-- 显示5个邀请码 -->
        <template v-else>
          <div
            v-for="(item, index) in inviteCodes"
            :key="index"
            class="code-slot"
            :class="{ 'code-slot-used': item.status === 'used' }"
          >
            <div class="status-light" :class="item.status === 'active' ? 'status-active' : 'status-used'"></div>
            <div class="code-text" :class="{ 'code-used': item.status === 'used' }">{{ item.code }}</div>

            <!-- 可用状态显示复制按钮 -->
            <button v-if="item.status === 'active'" class="btn-copy" @click="copyCode(item.code)">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              {{ t('activity.invite.copy') }}
            </button>

            <!-- 已使用状态显示使用者 -->
            <div v-else class="used-tag">{{ t('activity.invite.usedBy', { user: item.usedBy || t('activity.invite.user') }) }}</div>
          </div>
        </template>
      </div>
    </div>
  </NModal>
</template>

<style scoped lang="less">
/* Modal Wrapper */
.vault-modal-wrapper {
  :deep(.n-modal__mask) {
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(4px);
  }

  :deep(.n-modal-container) {
    background: transparent !important;
    box-shadow: none !important;
  }
}

/* 弹窗容器 */
.vault-modal {
  width: 100%;
  background: rgba(18, 18, 18, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  box-shadow: 0 50px 100px -20px rgba(0, 0, 0, 0.9);
  overflow: hidden;
  position: relative;
  animation: floatUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes floatUp {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* 关闭按钮 */
.close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 32px;
  height: 32px;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  z-index: 10;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

/* 顶部区域 */
.vault-header {
  padding: 32px 32px 24px 32px;
  text-align: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.02) 0%, rgba(0, 0, 0, 0) 100%);
}

.vault-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #222, #111);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  margin: 0 auto 16px auto;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.vault-title {
  font-size: 20px;
  font-weight: 700;
  color: #fff;
  margin-bottom: 6px;
}

.vault-subtitle {
  font-size: 13px;
  color: #888;
  margin-bottom: 24px;
}

/* 数据仪表盘 */
.stats-row {
  display: flex;
  gap: 12px;
}

.stat-card {
  flex: 1;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #fff;
  margin-bottom: 2px;
}

.stat-label {
  font-size: 11px;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-highlight {
  color: #edcf83;
  text-shadow: 0 0 10px rgba(237,207,131, 0.3);
}

/* 邀请码列表 */
.vault-body {
  padding: 24px 32px 32px 32px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 340px;
  overflow-y: auto;
}

.loading-state {
  text-align: center;
  color: #666;
  padding: 40px 0;
}

.code-slot {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #0a0a0a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 4px 4px 4px 16px;
  transition: border-color 0.2s;
}

.code-slot:hover {
  border-color: rgba(255, 255, 255, 0.15);
}

.code-slot-used {
  opacity: 0.6;
  background: transparent;
}

/* 状态灯 */
.status-light {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-active {
  background: #edcf83;
  box-shadow: 0 0 6px #edcf83;
  animation: blink 3s infinite;
}

.status-used {
  background: #444;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

/* 邀请码文本 */
.code-text {
  flex: 1;
  font-family: 'JetBrains Mono', monospace;
  font-size: 15px;
  color: #fff;
  letter-spacing: 1px;
}

.code-used {
  color: #555;
  text-decoration: line-through;
}

/* 复制按钮 */
.btn-copy {
  background: #222;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #ccc;
  height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-copy:hover {
  background: #333;
  color: #fff;
}

.btn-copy:active {
  transform: scale(0.96);
}

/* 已使用标签 */
.used-tag {
  font-size: 11px;
  color: #444;
  padding-right: 12px;
  font-style: italic;
}

/* 响应式 */
@media (max-width: 768px) {
  .vault-modal {
    border-radius: 16px;
  }

  .vault-header {
    padding: 24px 20px 20px 20px;
  }

  .vault-body {
    padding: 20px;
  }
}
</style>
