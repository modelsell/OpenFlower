<script setup lang="ts">
const props = defineProps<
{
  title: string
  value: string
}>({})
</script>

<template>
  <div v-if="props?.value" class="space-y-[15px]">
    <div class="font-[600]">
      {{ $props?.title }}
    </div>
    <div>
      {{ $props?.value }}
    </div>
  </div>
</template>
