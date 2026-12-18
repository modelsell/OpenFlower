<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ss } from '@/utils/storage'
import { buildModelsellLoginUrl } from './modelsellLogin'
import modelsellLogo from '@/assets/modelsell-logo.png'

defineProps<{ isInternational?: boolean }>()
const route = useRoute()
const loginUrl = computed(() => buildModelsellLoginUrl(import.meta.env.VITE_GLOB_API_URL, [
  ss.get('loginRedirect'),
  route.query.redirect,
  route.path === '/login' ? undefined : route.fullPath,
]))
</script>

<template>
  <a
    :href="loginUrl"
    :aria-label="isInternational ? 'Continue with ModelSell' : '使用 ModelSell 账号登录'"
    data-login-provider="modelsell"
    class="modelsell-login px-3 py-2 rounded-full bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-200"
  >
    <img :src="modelsellLogo" alt="" width="20" height="20" class="shrink-0 object-contain" />
    <span>ModelSell</span>
  </a>
</template>

<style scoped>
.modelsell-login { text-decoration: none; }
.modelsell-login:focus-visible { outline: 2px solid #a78bfa; outline-offset: 3px; }
</style>
