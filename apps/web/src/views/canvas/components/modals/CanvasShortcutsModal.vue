<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/locales'

const props = defineProps<{
  show: boolean
  isMac: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const ctrlKey = computed(() => props.isMac ? '⌘' : 'Ctrl')
const shiftKey = computed(() => props.isMac ? '⇧' : 'Shift')

const shortcutSections = computed(() => [
  {
    title: t('canvas.leftToolbar.shortcuts.nav_section'),
    shortcuts: [
      { label: t('canvas.leftToolbar.shortcuts.pan_canvas'), keys: [t('canvas.leftToolbar.shortcuts.hold_space'), t('canvas.leftToolbar.shortcuts.drag')] },
      { label: t('canvas.leftToolbar.shortcuts.zoom'), keys: [ctrlKey.value, t('canvas.leftToolbar.shortcuts.scroll')] },
      { label: t('canvas.leftToolbar.shortcuts.zoom_in_out'), keys: [ctrlKey.value, '+ / -'] },
      { label: t('canvas.leftToolbar.shortcuts.zoom_to_100'), keys: [ctrlKey.value, '0'] },
    ]
  },
  {
    title: t('canvas.leftToolbar.shortcuts.edit_section'),
    shortcuts: [
      { label: t('canvas.leftToolbar.shortcuts.select_node'), keys: [t('canvas.leftToolbar.shortcuts.click')] },
      { label: t('canvas.leftToolbar.multi_select'), keys: [ctrlKey.value, `${t('canvas.leftToolbar.shortcuts.click')} / ${t('canvas.leftToolbar.shortcuts.drag')}`] },
      { label: t('canvas.leftToolbar.shortcuts.copy_node'), keys: [ctrlKey.value, 'C'] },
      { label: t('canvas.leftToolbar.shortcuts.paste_node'), keys: [ctrlKey.value, 'V'] },
      { label: t('canvas.leftToolbar.shortcuts.delete_node'), keys: ['Backspace / Del'] },
    ]
  },
  {
    title: t('canvas.leftToolbar.shortcuts.history_section'),
    shortcuts: [
      { label: t('canvas.leftToolbar.shortcuts.undo'), keys: [ctrlKey.value, 'Z'] },
      { label: t('canvas.leftToolbar.shortcuts.redo'), keys: [ctrlKey.value, shiftKey.value, 'Z'] },
    ]
  }
])
</script>

<template>
  <n-modal
    :show="props.show"
    preset="card"
    :title="t('canvas.leftToolbar.shortcuts_title')"
    :mask-closable="true"
    :style="{ width: 'min(480px, 95vw)', borderRadius: '16px' }"
    class="shortcuts-modal"
    @update:show="(v:boolean)=>emit('update:show', v)"
  >
    <div class="flex flex-col gap-6 py-2">
      <div v-for="section in shortcutSections" :key="section.title" class="flex flex-col gap-3">
        <h3 class="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 px-1">
          {{ section.title }}
        </h3>
        <div class="flex flex-col gap-1">
          <div
            v-for="shortcut in section.shortcuts"
            :key="shortcut.label"
            class="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
          >
            <span class="text-sm text-gray-700 dark:text-gray-300">{{ shortcut.label }}</span>
            <div class="flex items-center gap-1.5">
              <template v-for="(key, idx) in shortcut.keys" :key="idx">
                <kbd class="px-1.5 py-0.5 text-[11px] font-sans font-medium bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-md text-gray-600 dark:text-gray-300 shadow-sm min-w-[1.5em] text-center">
                  {{ key }}
                </kbd>
                <span v-if="idx < shortcut.keys.length - 1" class="text-xs text-gray-400">+</span>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </n-modal>
</template>

<style scoped lang="less">
:deep(.n-card-header__title) {
  font-size: 1.1rem;
  font-weight: 700;
}
.shortcuts-modal {
  background: rgba(255, 255, 255, 0.9) !important;
  backdrop-filter: blur(20px) !important;
}
:deep(.dark) .shortcuts-modal {
  background: rgba(24, 24, 24, 0.8) !important;
  border: 1px solid rgba(255, 255, 255, 0.1);
}
</style>
