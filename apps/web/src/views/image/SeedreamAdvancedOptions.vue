<script setup lang="ts">
import { computed } from 'vue'
import { NSelect, NSwitch } from 'naive-ui'
import { createSeedreamImageOptions, type SeedreamImageOptions } from './imageModelCatalog'

const props = defineProps<{ model: string; options?: Partial<SeedreamImageOptions>; referenceCount: number; disabled?: boolean }>()
const emit = defineEmits<{ (event: 'update:options', value: SeedreamImageOptions): void }>()
const options = computed(() => createSeedreamImageOptions(props.model, props.options))
function update(patch: Partial<SeedreamImageOptions>) { emit('update:options', { ...options.value, ...patch }) }
function updateBackground(value: unknown) { update({ background: value === 'transparent' ? 'transparent' : 'opaque' }) }
function updatePromptMode(value: unknown) { update({ optimizePromptMode: value === 'fast' ? 'fast' : 'standard' }) }
</script>

<template>
  <div class="seedream-options">
    <label class="seedream-option-row">
      <span>图层拆分</span>
      <NSwitch :value="options.layerDecomposition" :disabled="disabled || (!referenceCount && !options.layerDecomposition)" @update:value="value => update({ layerDecomposition: value === true })" />
    </label>
    <p v-if="options.layerDecomposition">参考图将拆分为底图和透明图层，保持原图比例。</p>
    <p v-else-if="!referenceCount">添加参考图后可使用图层拆分。</p>
    <label class="seedream-option-row">
      <span>背景</span>
      <NSelect :value="options.background" :disabled="disabled" :options="[{ label: '不透明', value: 'opaque' }, { label: '透明', value: 'transparent' }]" size="small" @update:value="updateBackground" />
    </label>
    <p v-if="options.background === 'transparent'">仅支持一张含透明通道的参考图，输出为 PNG。</p>
    <label v-if="model === 'dola-seedream-5-0-pro-260628'" class="seedream-option-row">
      <span>提示词优化</span>
      <NSelect :value="options.optimizePromptMode" :disabled="disabled" :options="[{ label: '标准', value: 'standard' }, { label: '快速', value: 'fast' }]" size="small" @update:value="updatePromptMode" />
    </label>
    <label class="seedream-option-row">
      <span>AI 生成水印</span>
      <NSwitch :value="options.watermark" :disabled="disabled" @update:value="value => update({ watermark: value === true })" />
    </label>
  </div>
</template>

<style scoped>
.seedream-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; padding: 10px 0; font-size: 11px; color: #b5b5b5; }
.seedream-option-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.seedream-option-row :deep(.n-select) { width: 92px; }
.seedream-options p { grid-column: 1 / -1; margin: 0; color: #888; font-size: 10px; line-height: 1.5; }
</style>
