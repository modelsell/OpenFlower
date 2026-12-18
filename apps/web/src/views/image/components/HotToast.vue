<script setup lang="ts">
import {} from 'vue'
defineProps<{ msg?: string }>()
import { useAuthStore } from '@/store'
const authStore = useAuthStore()
const globalConfig = computed(() => authStore.globalConfig)
</script>
<template>
	<div
		class="wish-b p-3 text-[13px] bg-[#F7F7FA] dark:bg-[#353944] dark:text-[white] primaryRadius font-[600]"
		v-safe-html="msg || globalConfig.mjNoticeInfo"></div>
</template>
