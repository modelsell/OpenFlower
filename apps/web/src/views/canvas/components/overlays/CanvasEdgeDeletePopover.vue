<script setup lang="ts">
import { t } from '@/locales'

const props = defineProps<{
  visible: boolean
  pos: { x: number; y: number } | null
}>()

const emit = defineEmits<{
  (e: 'delete'): void
}>()
</script>

<template>
  <div v-if="props.visible && props.pos" class="edge-delete-pop fixed z-[10001]" :style="{ left: (props.pos.x - 8) + 'px', top: (props.pos.y - 8) + 'px' }">
    <n-tooltip display-directive="show" trigger="hover" placement="top" :show-arrow="false">
      <template #trigger>
        <div
          class="w-6 h-6 flex items-center justify-center rounded-full bg-white dark:bg-[#181818] border border-[#e5e7eb] dark:border-[#333] cursor-pointer shadow hover:bg-red-500 hover:text-white transition-colors"
          @click.stop="emit('delete')"
          :title="t('canvas.leftToolbar.deleteEdge')"
        >
          ×
        </div>
      </template>
      {{ t('canvas.leftToolbar.deleteEdge') }}
    </n-tooltip>
  </div>
</template>
