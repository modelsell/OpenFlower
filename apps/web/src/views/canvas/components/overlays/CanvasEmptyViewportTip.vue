<script setup lang="ts">
import { t } from '@/locales'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'fit-view'): void
}>()
</script>

<template>
  <Transition name="slide-up">
    <div v-if="props.visible" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] pointer-events-auto">
      <div class="bg-white/90 dark:bg-[#181818]/90 backdrop-blur-xl border border-gray-200 dark:border-[#333] text-gray-900 dark:text-gray-100 rounded-2xl shadow-2xl px-4 py-2 flex items-center gap-3">
        <span class="text-xs sm:text-sm text-gray-600 dark:text-gray-300">{{ t('canvas.leftToolbar.emptyViewportHint') }}</span>
        <n-button size="small" type="primary" class="!bg-[#edcf83] !border-[#edcf83] !text-black" @click="emit('fit-view')">
          {{ t('canvas.leftToolbar.backToContent') }}
        </n-button>
      </div>
    </div>
  </Transition>
</template>

<style scoped lang="less">
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.25s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
