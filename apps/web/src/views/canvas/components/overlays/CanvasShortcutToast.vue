<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { CloseOutline } from '@vicons/ionicons5'
import { t } from '@/locales'

const visible = ref(false)

onMounted(() => {
  const hasSeen = localStorage.getItem('hasSeenCanvasHints')
  if (!hasSeen) {
    visible.value = true
    localStorage.setItem('hasSeenCanvasHints', 'true')

    // Auto hide after 8 seconds
    setTimeout(() => {
      visible.value = false
    }, 8000)
  }
})

const close = () => {
  visible.value = false
}
</script>

<template>
  <Transition name="toast-slide">
    <div v-if="visible" class="fixed bottom-20 left-1/2 -translate-x-1/2 z-[11000] pointer-events-auto">
      <div class="bg-black/60 dark:bg-white/10 backdrop-blur-xl border border-white/10 text-white rounded-2xl shadow-2xl px-5 py-3 flex items-center gap-4 min-w-[320px] justify-between">
        <div class="flex items-center gap-2">
          <span class="text-lg">💡</span>
          <span class="text-sm font-medium">{{ t('canvas.leftToolbar.shortcuts_tip') }}</span>
        </div>
        <button class="p-1 hover:bg-white/10 rounded-full transition-colors" @click="close">
          <n-icon size="18"><CloseOutline /></n-icon>
        </button>
      </div>
    </div>
  </Transition>
</template>


<style scoped lang="less">
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.toast-slide-enter-from {
  opacity: 0;
  transform: translate(-50%, 20px);
}
.toast-slide-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
