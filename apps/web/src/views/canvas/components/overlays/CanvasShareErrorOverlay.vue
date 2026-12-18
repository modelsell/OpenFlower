<script setup lang="ts">
const props = defineProps<{
  shareError: boolean
}>()
</script>

<template>
  <div v-if="props.shareError">
    <div class="fixed top-4 left-1/2 -translate-x-1/2 z-[10002] px-4 py-2 rounded-md bg-[#ef4444] text-white shadow">
      当前分享链接已过期
    </div>
    <div class="fixed inset-0 z-[10003] bg-black/40 backdrop-blur-sm flex items-center justify-center">
      <div class="px-6 py-3 bg-white dark:bg-[#181818] border border-[#e5e7eb] dark:border-[#333] rounded-md shadow text-gray-700 dark:text-gray-200">
        当前画布你没有访问权限，请联系所属者
      </div>
    </div>
  </div>
</template>
