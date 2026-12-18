<script setup lang="ts">
defineProps<{
  value: string | number | null
  options: Array<{ label: string; value: string | number }>
  disabled?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  (event: 'update:value', value: string | number): void
}>()
</script>

<template>
  <n-select
    :value="value"
    :options="options"
    :disabled="disabled"
    :placeholder="placeholder"
    :consistent-menu-width="false"
    @update:value="nextValue => emit('update:value', nextValue)"
  />
</template>

<style scoped>
:deep(.n-base-selection) { min-height: 40px; background: #141414 !important; border-color: rgba(255,255,255,.08) !important; }
:deep(.n-base-selection--active) { border-color: #edcf83 !important; box-shadow: 0 0 0 2px rgba(237,207,131,.12) !important; }
</style>
