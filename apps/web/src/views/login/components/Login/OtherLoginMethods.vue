<script setup lang="ts">
import { NIcon } from 'naive-ui'
import { LogoGoogle } from '@vicons/ionicons5'
import ModelsellLogin from './ModelsellLogin.vue'

defineProps<{ isInternational?: boolean }>()

function loginWithGoogle() {
  const base = String(import.meta.env.VITE_GLOB_API_URL || '/api').replace(/\/+$/, '')
  window.location.href = `${base}/auth/google`
}
</script>

<template>
  <section data-login-alternatives class="border-t border-gray-100 dark:border-gray-800 pt-5">
    <p class="mb-3 text-center text-xs text-gray-400">
      {{ isInternational ? 'Other sign-in options' : '其他方式登录' }}
    </p>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        :aria-label="isInternational ? 'Continue with Google' : '使用 Google 账号登录'"
        class="px-3 py-2 rounded-full bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-200"
        @click="loginWithGoogle"
      >
        <NIcon size="20" color="#DB4437"><LogoGoogle /></NIcon>
        <span>Google</span>
      </button>
      <ModelsellLogin :is-international="isInternational" />
    </div>
  </section>
</template>
