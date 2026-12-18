<script setup lang="ts">
import { t } from '@/locales'
import { DocumentTextOutline, ImageOutline, VideocamOutline } from '@vicons/ionicons5'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'add-text'): void
  (e: 'add-image'): void
  (e: 'add-video'): void
}>()
</script>

<template>
  <div v-if="props.visible" class="canvas-guide fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[400]">
    <div class="guide-title">{{ t('canvas.leftToolbar.addNodeToStart') }}</div>
    <div class="guide-actions">
      <n-button secondary @click="emit('add-text')"><n-icon><DocumentTextOutline /></n-icon><span class="guide-label">{{ t('canvas.leftToolbar.textNode') }}</span></n-button>
      <n-button secondary @click="emit('add-image')"><n-icon><ImageOutline /></n-icon><span class="guide-label">{{ t('canvas.leftToolbar.imageNode') }}</span></n-button>
      <n-button secondary @click="emit('add-video')"><n-icon><VideocamOutline /></n-icon><span class="guide-label">{{ t('canvas.leftToolbar.videoNode') }}</span></n-button>
    </div>
    <div class="guide-title">{{ t('canvas.leftToolbar.moveCanvasHint') }}</div>
  </div>
</template>

<style scoped lang="less">
.guide-title { font-size: 14px; color: #666666; margin-bottom: 10px; text-align: center; padding: 20px 0; }
.guide-actions { display: flex; gap: 10px; justify-content: center; }
.guide-actions .guide-label { margin-left: 8px; }
</style>
