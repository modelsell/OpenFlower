<script setup lang="ts">
import { computed, ref } from 'vue'
import { AddOutline, InformationCircleOutline, RemoveOutline, ScanOutline } from '@vicons/ionicons5'
import CanvasShortcutsModal from '../modals/CanvasShortcutsModal.vue'
import { t } from '@/locales'

const props = defineProps<{
  zoom: number
  isMac: boolean
}>()

const emit = defineEmits<{
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'fit-view'): void
  (e: 'zoom-to', value: number): void
}>()

const showShortcuts = ref(false)
const zoomLabel = computed(() => Math.round((props.zoom || 1) * 100))
</script>

<template>
  <div class="canvas-toolbar-bottom-left absolute bottom-3 left-3 z-[10000] flex items-center gap-1 pointer-events-auto bg-white/70 dark:bg-[#181818]/70 backdrop-blur-md border border-[#e5e7eb]/60 dark:border-[#333]/60 rounded-full shadow-lg px-2 py-1">
    <n-tooltip placement="top">
      <template #trigger>
        <n-button quaternary circle size="small" @click="emit('zoom-out')"><n-icon size="16"><RemoveOutline /></n-icon></n-button>
      </template>
      {{ t('canvas.leftToolbar.zoomOut') }}
    </n-tooltip>

    <n-popover trigger="click" placement="top" :show-arrow="false" style="padding: 4px; border-radius: 12px;">
      <template #trigger>
        <div class="w-[48px] text-center text-xs font-medium cursor-pointer select-none text-gray-700 dark:text-gray-200 hover:text-[#edcf83] transition-colors" style="font-feature-settings: 'tnum';">
          {{ zoomLabel }}%
        </div>
      </template>
      <div class="flex flex-col gap-1 min-w-[140px] p-1 bg-white dark:bg-[#181818] rounded-lg border border-[#e5e7eb] dark:border-[#333]">
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs flex items-center justify-between transition-colors text-gray-700 dark:text-gray-200" @click="emit('zoom-in')">
          <span>{{ t('canvas.leftToolbar.zoomInCanvas') }}</span>
          <span class="text-gray-400 text-[10px]">{{ props.isMac ? '⌘' : 'Ctrl' }} +</span>
        </div>
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs flex items-center justify-between transition-colors text-gray-700 dark:text-gray-200" @click="emit('zoom-out')">
          <span>{{ t('canvas.leftToolbar.zoomOutCanvas') }}</span>
          <span class="text-gray-400 text-[10px]">{{ props.isMac ? '⌘' : 'Ctrl' }} -</span>
        </div>
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs flex items-center justify-between transition-colors text-gray-700 dark:text-gray-200" @click="emit('fit-view')">
          <span>{{ t('canvas.leftToolbar.fitContent') }}</span>
          <span class="text-gray-400 text-[10px]">Fit</span>
        </div>
        <div class="h-px bg-gray-100 dark:bg-gray-700 my-1"></div>
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs transition-colors text-gray-700 dark:text-gray-200" @click="emit('zoom-to', 0.1)">{{ t('canvas.leftToolbar.zoomTo10') }}</div>
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs transition-colors text-gray-700 dark:text-gray-200" @click="emit('zoom-to', 0.5)">{{ t('canvas.leftToolbar.zoomTo50') }}</div>
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs flex items-center justify-between transition-colors text-gray-700 dark:text-gray-200" @click="emit('zoom-to', 1.0)">
          <span>{{ t('canvas.leftToolbar.zoomTo100') }}</span>
          <span class="text-gray-400 text-[10px]">{{ props.isMac ? '⌘ 0' : 'Ctrl 0' }}</span>
        </div>
        <div class="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer text-xs transition-colors text-gray-700 dark:text-gray-200" @click="emit('zoom-to', 2.0)">{{ t('canvas.leftToolbar.zoomTo200') }}</div>
      </div>
    </n-popover>

    <n-tooltip placement="top">
      <template #trigger>
        <n-button quaternary circle size="small" @click="emit('zoom-in')"><n-icon size="16"><AddOutline /></n-icon></n-button>
      </template>
      {{ t('canvas.leftToolbar.zoomIn') }}
    </n-tooltip>

    <div class="w-px h-4 bg-gray-200 dark:bg-[#333] mx-0.5"></div>

    <n-tooltip placement="top">
      <template #trigger>
        <button
          type="button"
          class="canvas-fit-button text-gray-700 dark:text-gray-200 hover:text-[#edcf83]"
          @click="emit('fit-view')"
        >
          <n-icon size="15"><ScanOutline /></n-icon>
          <span>{{ t('canvas.leftToolbar.fitContent') }}</span>
        </button>
      </template>
      {{ t('canvas.leftToolbar.fitContent') }}
    </n-tooltip>

    <div class="w-px h-4 bg-gray-200 dark:bg-[#333] mx-0.5"></div>

    <n-tooltip placement="top">
      <template #trigger>
        <n-button quaternary circle size="small" @click="showShortcuts = true">
          <n-icon size="16"><InformationCircleOutline /></n-icon>
        </n-button>
      </template>
      {{ t('canvas.leftToolbar.shortcuts_title') }}
    </n-tooltip>

    <CanvasShortcutsModal v-model:show="showShortcuts" :is-mac="isMac" />
  </div>
</template>

<style scoped>
.canvas-fit-button {
  display: inline-flex;
  align-items: center;
  height: 28px;
  gap: 4px;
  padding: 0 10px 0 8px;
  border: 0;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.06);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
}

.canvas-fit-button:hover {
  background: rgba(237,207,131, 0.14);
  box-shadow: inset 0 0 0 1px rgba(237,207,131, 0.22);
}

:global(.dark) .canvas-fit-button {
  background: rgba(255, 255, 255, 0.08);
}

:global(.dark) .canvas-fit-button:hover {
  background: rgba(237,207,131, 0.16);
}
</style>
