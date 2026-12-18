<script setup lang="ts">
import fallbackCover from '@openflower/ui/home/assets/flower-bloom.jpg'

defineProps<{ src?: string | null }>()

function useFallback(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  if (image.getAttribute('src') !== fallbackCover) image.src = fallbackCover
}
</script>

<template>
  <img :key="src || fallbackCover" :src="src || fallbackCover" alt="" @error.once="useFallback" />
</template>
