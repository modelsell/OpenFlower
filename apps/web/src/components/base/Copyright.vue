<script setup lang="ts">
import { useAuthStore } from '@/store'
const authStore = useAuthStore()
const globalConfig = computed(() => authStore.globalConfig)
withDefaults(defineProps<{
  isLeft?: boolean
}>(), {
  isLeft: false
})

</script>

<template>
  <div class="text-[#7A808A] flex items-center justify-center  bg-white border-t border-#e5e7eb-300 w-full dark:bg-[#18181c] dark:border-neutral-800">
    <div
      :class="{'w-[345px] truncate text-center': isLeft}">
     © 版权 {{ globalConfig.companyName }} <a href=" https://beian.miit.gov.cn/">{{ globalConfig.filingNumber }} </a>

    </div>
  </div>
</template>