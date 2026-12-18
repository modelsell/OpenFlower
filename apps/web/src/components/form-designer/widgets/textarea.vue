<template>
   <NInput
    v-bind="props"
    v-model:value="value"
    type="textarea"
    class="max-h-[200px] "
    :autosize="autosize ? { minRows: 2 } : false" />
</template>

<script setup lang="ts">
import {NInput} from 'naive-ui'

const props= withDefaults(
	defineProps<{
		modelValue?: string | null
		autosize?: boolean
	}>(),
	{}
)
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
