<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  id: string
  data?: Record<string, any>
  selected?: boolean
  editable?: boolean
  registerNodeEl?: (id: string, el: Element | null) => void
}

const props = defineProps<Props>()
const emit = defineEmits<{ (e: 'start-edit-title'): void; (e: 'commit-edit-title', ev: FocusEvent): void; (e: 'select'): void }>()
const title = computed(() => String((props.data as any)?.title || '').trim())
const editable = computed(() => !!props.editable)
</script>

<template>
  <div
    :ref="el => registerNodeEl && registerNodeEl(id, el as any)"
    class="group-node relative w-full h-full rounded-lg"
  >
    <div
      class="group-title absolute -top-3 left-2 px-2 text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-[#0a0a0a] outline-none cursor-text"
      :contenteditable="editable"
      @mousedown.stop
      @click="emit('select')"
      @dblclick="emit('start-edit-title')"
      @blur="(e) => emit('commit-edit-title', e)"
    >
      {{ title }}
    </div>
  </div>
</template>

<style scoped>
.group-title {
  pointer-events: auto;
}
.group-title:empty:before {
  content: 'Group';
  color: #9ca3af;
}
</style>
