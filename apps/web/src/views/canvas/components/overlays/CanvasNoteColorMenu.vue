<script setup lang="ts">
const props = defineProps<{
  visible: boolean
  pos: { x: number; y: number } | null
  palettes: string[]
  currentColor: string
  animating: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'pick', color: string): void
}>()
</script>

<template>
  <div v-if="props.visible && props.pos" class="fixed z-[600]" :style="{ left: (props.pos.x || 0) + 'px', top: (props.pos.y || 0) + 'px' }" @click.self="emit('close')">
    <div class="note-color-pop flex items-center gap-2 px-3 py-1 rounded-[12px] bg-white/90 dark:bg-[#181818]/90 text-gray-900 dark:text-white backdrop-blur-[2px] shadow-lg border border-gray-200 dark:border-[#333]" :class="props.animating ? 'show' : ''" :style="{ width: '300px' }">
      <button
        v-for="c in props.palettes"
        :key="c"
        class="w-5 h-5 rounded-full border border-black/10 dark:border-white/20 transition-transform duration-150"
        :class="String(props.currentColor) === String(c) ? 'ring-2 ring-gray-900 dark:ring-white outline outline-2 outline-white/60 dark:outline-black/60 scale-105' : 'hover:scale-105'"
        :style="{ background: c }"
        @click.stop="emit('pick', c)"
      ></button>
    </div>
  </div>
</template>

<style scoped lang="less">
.note-color-pop { opacity: 0; transform: translateX(18px); transition: transform 0.18s ease, opacity 0.18s ease; }
.note-color-pop.show { opacity: 1; transform: translateX(0); }
</style>
