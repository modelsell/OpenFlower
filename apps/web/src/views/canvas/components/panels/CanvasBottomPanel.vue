<script setup lang="ts">
import { ref, onBeforeUnmount, watch, nextTick } from 'vue'

const props = defineProps<{
  activeId: string | null
  activeType: 'text' | 'image' | 'video' | 'music' | null
}>()

const emit = defineEmits(['close'])

const panelRef = ref<HTMLElement | null>(null)
const isPromptExpanded = ref(false)
let clickOutsideHandler: ((e: MouseEvent) => void) | null = null
let observer: MutationObserver | null = null

function syncPromptExpanded() {
  isPromptExpanded.value = !!panelRef.value?.querySelector('[data-prompt-expanded="true"]')
}

function handleClickOutside(e: MouseEvent) {
  if (!props.activeId || !props.activeType) return
  const selection = window.getSelection()
  if (selection && selection.toString().length > 0) return

  const target = e.target as HTMLElement
  if (target.closest('.vue-flow__minimap')) return

  const overlayEl = target.closest('.n-popover, .n-dropdown, .n-popselect, .n-base-select-menu, .n-select-menu, .n-cascader-menu, .n-date-picker-panel, .n-time-picker-panel, .n-color-picker-panel, .v-binder-follower-container, .n-modal, .n-dialog')
  if (overlayEl) return

  const nodeEl = target.closest('.vue-flow__node')
  if (nodeEl) return

  const edgeEl = target.closest('.vue-flow__edge')
  if (edgeEl) return

  const connectMenuEl = target.closest('.connect-menu, .context-menu')
  if (connectMenuEl) return

  if (panelRef.value && panelRef.value.contains(target)) return

  emit('close')
}

// 监听 activeId 变化，动态添加/移除事件监听
watch(() => props.activeId, (newVal) => {
  nextTick(syncPromptExpanded)
  if (newVal) {
    // 面板显示时，延迟添加监听器，避免点击节点时立即触发
    nextTick(() => {
      setTimeout(() => {
        if (!clickOutsideHandler) {
          clickOutsideHandler = handleClickOutside
          document.addEventListener('click', clickOutsideHandler)
        }
      }, 150)
    })
  } else {
    // 面板隐藏时，移除监听器
    if (clickOutsideHandler) {
      document.removeEventListener('click', clickOutsideHandler)
      clickOutsideHandler = null
    }
  }
}, { immediate: true })

watch(panelRef, (el) => {
  observer?.disconnect()
  observer = null
  if (el) {
    observer = new MutationObserver(syncPromptExpanded)
    observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-prompt-expanded'] })
  }
  nextTick(syncPromptExpanded)
})

onBeforeUnmount(() => {
  if (clickOutsideHandler) {
    document.removeEventListener('click', clickOutsideHandler)
    clickOutsideHandler = null
  }
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <Transition name="slide-up" mode="out-in">
    <div
      v-if="activeId && activeType"
      ref="panelRef"
      class="canvas-bottom-panel nodrag nopan nowheel fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex items-center justify-center"
      :class="{ 'canvas-bottom-panel--prompt-expanded': isPromptExpanded }"
      @mousedown.stop
      @mouseup.stop
      @click.stop
      @dblclick.stop
      @contextmenu.stop
      @wheel.stop
      @dragenter.prevent.stop
      @dragover.prevent.stop
      @drop.prevent.stop
    >
      <div
        class="canvas-bottom-panel__shell bg-white/90 dark:bg-[#181818]/90 backdrop-blur-xl border border-gray-200 dark:border-[#333] text-gray-900 dark:text-gray-100 rounded-2xl shadow-2xl px-2 py-2 flex items-center gap-4 transition-all duration-300"
      >
        <slot></slot>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}

.canvas-bottom-panel--prompt-expanded {
  bottom: 64px;
}

.canvas-bottom-panel--prompt-expanded .canvas-bottom-panel__shell {
  width: min(800px, calc(100vw - 120px));
  height: min(600px, calc(100vh - 128px));
  align-items: stretch;
  padding: 12px;
  border-radius: 12px;
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translate(-50%, 100%);
  opacity: 0;
}
</style>
