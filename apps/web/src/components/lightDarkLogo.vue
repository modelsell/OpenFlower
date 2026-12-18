<script setup lang="ts">
import { computed, ref, watch, withDefaults } from 'vue'
import { useIsDark } from '@/hooks/useIsDark'
import { useAuthStore } from '@/store'

withDefaults(
  defineProps<{
    h?: number
    disableLink?: boolean
  }>(),
  {
    h: 30,
    disableLink: false,
  },
)

const isDrak = useIsDark()
const authStore = useAuthStore()
const fallbackLogoPath = '/logo.svg'
const logoPath = computed(() => authStore.globalConfig.clientLogoPath)
const darkLogoPath = computed(() => authStore.globalConfig.darkClientLogoPath)
const homePage = computed(() => authStore.globalConfig.clientHomePath || '/')
const configuredLogoSrc = computed(() => {
  const lightLogo = logoPath.value || fallbackLogoPath
  return isDrak.value ? (darkLogoPath.value || lightLogo) : lightLogo
})
const logoSrc = ref(fallbackLogoPath)
watch(configuredLogoSrc, (src) => {
  logoSrc.value = src || fallbackLogoPath
}, { immediate: true })
function handleLogoError() {
  if (logoSrc.value !== fallbackLogoPath)
    logoSrc.value = fallbackLogoPath
}
</script>

<template>
  <img
    v-if="disableLink"
    draggable="false"
    :src="logoSrc"
    alt=""
    class="h-[30px] !rounded-none"
    :style="{ height: `${h}px` }"
    @error="handleLogoError"
  >
  <RouterLink v-else :to="homePage">
    <img
      draggable="false"
      :src="logoSrc"
      alt=""
      class="h-[30px] !rounded-none"
      :style="{ height: `${h}px` }"
      @error="handleLogoError"
    >
  </RouterLink>
</template>
