<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/store'
import { setLocale } from '@/locales'
import { homeCopy, mountHome, renderHome, resolveHomeLanguage } from '@openflower/ui/home'
import bloomUrl from '@openflower/ui/home/assets/flower-bloom.jpg'
import '@openflower/ui/home/styles.css'

const router = useRouter()
const appStore = useAppStore()
const root = ref<HTMLElement | null>(null)
const language = computed(() => resolveHomeLanguage(appStore.language))
const copy = computed(() => homeCopy[language.value])
// This HTML comes only from our checked-in renderer and copy, never from user content.
const content = computed(() => renderHome({ language: language.value, imageUrl: bloomUrl }))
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
watch(language, initialize, { flush: 'post' })
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="root" class="om-home" :lang="language">
    <a class="om-skip" href="#om-main">{{ copy.skip }}</a>
    <div v-html="content" />
  </div>
</template>
