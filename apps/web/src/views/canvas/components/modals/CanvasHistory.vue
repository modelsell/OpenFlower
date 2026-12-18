<script setup lang="ts">
import { ref, watch } from 'vue'
import { NModal, NCard, NList, NListItem, NThing, NButton, NPopconfirm, NSpin, NEmpty, NIcon, NTag } from 'naive-ui'
import { fetchCanvasSnapshots, fetchCanvasSnapshotDetail } from '@/api/canvasProject'
import { TimeOutline, RefreshOutline, CloudUploadOutline } from '@vicons/ionicons5'

const props = defineProps<{
  show: boolean
  canvasId: string
}>()

const emit = defineEmits<{
  (e: 'update:show', v: boolean): void
  (e: 'restore', snapshot: { state: string }): void
}>()

const loading = ref(false)
const list = ref<any[]>([])

async function loadList() {
  if (!props.canvasId) return
  loading.value = true
  try {
    const res: any = await fetchCanvasSnapshots(props.canvasId)
    list.value = Array.isArray(res) ? res : (res?.data || [])
  } catch (e) {
    list.value = []
  } finally {
    loading.value = false
  }
}

watch(() => props.show, (v) => {
  if (v) loadList()
})

async function onRestore(id: number) {
  loading.value = true
  try {
    const res: any = await fetchCanvasSnapshotDetail(id)
    const data = res?.data || res
    if (data && data.state) {
      emit('restore', { state: data.state })
      emit('update:show', false)
      try { (window as any).$message?.success('已恢复到该版本') } catch {}
    }
  } catch (e) {
    try { (window as any).$message?.error('恢复失败') } catch {}
  } finally {
    loading.value = false
  }
}

function formatTime(t: string) {
  try {
    return new Date(t).toLocaleString()
  } catch {
    return t
  }
}
</script>

<template>
  <n-modal
    :show="show"
    preset="card"
    :mask-closable="true"
    :style="{ width: 'min(1024px, 96vw)', height: 'auto', maxHeight: '85vh' }"
    content-style="padding: 0; display: flex; flex-direction: column;"
    @update:show="(v) => emit('update:show', v)"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <span class="font-bold">画布历史记录</span>
        <span class="text-xs text-gray-500 font-normal bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">只保存最近10条历史记录</span>
      </div>
    </template>
    <template #header-extra>
      <n-button text style="font-size: 18px" @click="loadList">
        <n-icon><RefreshOutline /></n-icon>
      </n-button>
    </template>

    <div class="flex-1 overflow-auto p-4">
      <n-spin :show="loading">
        <n-list v-if="list.length" hoverable clickable bordered class="bg-white/50 dark:bg-[#181818]/50 rounded-lg">
          <n-list-item v-for="(item, index) in list" :key="item.id" class="group transition-colors hover:bg-gray-50 dark:hover:bg-white/5 !p-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-full bg-[#edcf83]/10 flex items-center justify-center text-[#edcf83] shrink-0">
                  <n-icon size="16"><TimeOutline /></n-icon>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-sm font-medium">自动快照 #{{ item.id }}</span>
                  <span class="text-xs text-gray-400 font-mono">{{ formatTime(item.createdAt) }}</span>
                  <n-tag v-if="index === 0" type="success" size="small" :bordered="false" round class="scale-90 origin-left">最新</n-tag>
                </div>
              </div>

              <n-popconfirm @positive-click="() => onRestore(item.id)">
                <template #trigger>
                  <n-button size="small" secondary type="primary" class="opacity-0 group-hover:opacity-100 transition-opacity">
                    <template #icon>
                      <n-icon><CloudUploadOutline /></n-icon>
                    </template>
                    恢复
                  </n-button>
                </template>
                确定要恢复到此版本吗？<br/>当前未保存的更改将会丢失。
              </n-popconfirm>
            </div>
          </n-list-item>
        </n-list>
        <n-empty v-else description="暂无历史快照" class="mt-10 mb-10">
          <template #extra>
            <div class="text-xs text-gray-400">系统会在您编辑时自动保存快照</div>
          </template>
        </n-empty>
      </n-spin>
    </div>
  </n-modal>
</template>
