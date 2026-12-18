<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/store'
import { setLocale } from '@/locales'
import { homeCopy, pageMeta, mountHome, renderHome, resolveHomeLanguage } from '@openflower/ui/home'
import fragrance from '@openflower/ui/home/assets/amber-fragrance.webp'
import flight from '@openflower/ui/home/assets/amber-flight.webp'
import blue from '@openflower/ui/home/assets/blue-bloom.webp'
import petal from '@openflower/ui/home/assets/drifting-petal.webp'
import wind from '@openflower/ui/home/assets/sea-wind.webp'
import bloom from '@openflower/ui/home/assets/flower-bloom.jpg'
import director from '@openflower/ui/home/assets/pro-director.webp'
import storyboard from '@openflower/ui/home/assets/pro-storyboard.webp'
import canvas from '@openflower/ui/home/assets/pro-canvas.webp'
import stage from '@openflower/ui/home/assets/pro-stage.webp'
import camera from '@openflower/ui/home/assets/pro-camera.webp'
import blocking from '@openflower/ui/home/assets/pro-blocking.webp'
import lighting from '@openflower/ui/home/assets/pro-lighting.webp'
import model from '@openflower/ui/home/assets/pro-model.webp'
import color from '@openflower/ui/home/assets/pro-color.webp'
import music from '@openflower/ui/home/assets/pro-music.webp'
import sequence from '@openflower/ui/home/assets/pro-sequence.webp'
import review from '@openflower/ui/home/assets/pro-review.webp'
import recording from '@openflower/ui/home/assets/pro-edit-demo.mp4'
import '@openflower/ui/home/styles.css'

const props = defineProps<{ page: 'home' | 'standard' | 'pro' }>()
const images = {
  bloom, blue, petal, wind, fragrance, flight,
  director, storyboard, canvas, stage, camera, blocking, lighting, model, color, music, sequence, review, recording,
}
const router = useRouter()
const appStore = useAppStore()
const root = ref<HTMLElement | null>(null)
const language = computed(() => resolveHomeLanguage(appStore.language))
const copy = computed(() => pageMeta(language.value, props.page))
// This HTML comes only from our checked-in renderer and copy, never from user content.
const content = computed(() => renderHome({ language: language.value, page: props.page, images }))
let cleanup: (() => void) | undefined

function initialize() {
  cleanup?.()
  if (!root.value) return
  document.title = copy.value.title
  document.querySelector('meta[name="description"]')?.setAttribute('content', copy.value.description)
  cleanup = mountHome(root.value, {
    navigate: (path: string) => { void router.push(path) },
    onLanguageChange: () => {
      const next = language.value === 'zh-CN' ? 'en-US' : 'zh-CN'
      appStore.setLanguage(next)
      setLocale(next)
    },
  })
}

onMounted(initialize)
watch([language, () => props.page], initialize, { flush: 'post' })
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="root" class="om-home" :lang="language">
    <a class="om-skip" href="#om-main">{{ homeCopy[language].skip }}</a>
    <div v-html="content" />
  </div>
</template>
