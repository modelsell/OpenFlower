<template>
  <NInput v-bind="props" v-model:value="value" />
</template>

<script setup lang="ts">
import {NInput} from 'naive-ui'

// const props = withDefaults(defineProps<{
//   modelValue: Record<string, any>

// }>)

const props= withDefaults(
	defineProps<{
		modelValue?: string | null
	}>(),
	{}
)
console.log('input',props.modelValue);


const emit = defineEmits<{
  (event: 'update:modelValue', value: any): void
}>()
const value = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  }
})
</script>
<!-- <style lang="scss" scoped></style> -->
