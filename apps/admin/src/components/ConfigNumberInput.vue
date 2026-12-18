<script setup lang="ts">
import { ElInputNumber } from 'element-plus'
import { useConfigNumber } from '@/utils/composables/useConfigNumber'

const value = defineModel<string | number | null>()
const numericValue = useConfigNumber(value)
</script>

<template>
  <ElInputNumber v-model="numericValue" />
</template>
