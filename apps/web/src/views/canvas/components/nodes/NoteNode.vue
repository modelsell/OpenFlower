<script setup lang="ts">
import { NodeResizer } from '@vue-flow/node-resizer'
import { NInput } from 'naive-ui'
import { computed, ref, watch } from 'vue'
const props = defineProps<{ id: string; data: any; selected: boolean; rows?: number; isLocked?: boolean; registerNodeEl?: (id: string, el: Element | null) => void }>()
const emit = defineEmits<{ (e: 'update:content', v: string): void; (e: 'update:color', v: string): void; (e: 'open-color-menu'): void; (e: 'focus'): void; (e: 'blur'): void }>()
const bg = computed(() => String((props.data || {}).color || '#FFF8B3'))
const palettes = [
  '#FFF8B3',
  '#FFE6A7',
  '#FFD8A8',
  '#FADADD',
  '#E9D5FF',
  '#D7F0FF',
  '#D5F5E3',
  '#D7FFF1',
  '#FFF4E6',
  '#E6F0FA',
]
const editorRef = ref<HTMLElement | null>(null)
const isComposing = ref(false)
function onRootClick() {
  emit('open-color-menu')
  if (props.selected) { try { editorRef.value?.focus?.(); emit('focus') } catch {} }
}
watch(() => props.selected, (v) => { if (v) emit('open-color-menu') })
</script>

<template>
  <div
    class="note-card relative w-full min-h-[100px] h-full box-border rounded-lg shadow-sm hover:shadow-md p-2.5 flex flex-col transition-shadow duration-200"
    :style="{ background: bg, color: '#111' }"
    :class="[selected ? 'border border-[#666666] shadow-[0_0_10px_rgba(102,102,102,0.3)]' : 'border border-[rgba(0,0,0,0.08)]']"
    :ref="el => registerNodeEl && registerNodeEl(id, el)"
    @click="onRootClick"
  >
    <NodeResizer v-if="selected" class="node-resizer" min-width="140" min-height="80" />
    <div v-if="!selected" class="note-content flex items-center justify-center w-full h-full text-center text-[18px] leading-[1.6] whitespace-pre-wrap">
      <div class="inline-block max-w-full px-1 text-center">{{ (data || {}).content || '' }}</div>
    </div>
    <div v-else class="note-edit w-full h-full flex items-center justify-center">
      <NInput
        type="textarea"
        :autosize="false"
        :resizable="false"
        :bordered="false"
        class="text-editor"
        :value="(data || {}).content"
        :rows="(rows || 6)"
        :readonly="!!isLocked"
        @update:value="(v:string)=>emit('update:content', v)"
        @focus="emit('focus')"
        @blur="emit('blur')"
      />
    </div>
  </div>

</template>

<style scoped>
.note-content { font-weight: 500; }
.note-content :deep(*) { color: #111; }
:deep(.text-editor.n-input) { width: 100%; height: 100%; border: none; background: transparent; padding: 0; }
:deep(.note-edit .n-input .n-input-wrapper) { padding-left: 0 !important; padding-right: 0 !important; }
:deep(.text-editor .n-input__textarea-el) { height: 100% !important; min-height: 100% !important; box-sizing: border-box; padding: 0 !important; line-height: 1.6 !important; text-align: center; font-size: 18px; color: #111; white-space: pre-wrap; }
</style>
