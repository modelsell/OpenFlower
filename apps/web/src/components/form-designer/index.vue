<template>
  <n-form
    ref="formRef"
    v-bind="props"
    :rules="formRules"
    :model="formData"
    labelPosition="top"
    @submit.prevent
  >
    <n-form-item
      v-for="item in formLists"
      :key="item.id"
      :prop="item.props.field"
      :label="item.props.title"
      :required="item.props.isRequired"
    >
      <component
        v-bind="item.props"
        :is="getWidgetByName(item.name)"
        v-model="formData[item.props.field]"
      />
    </n-form-item>
  </n-form>
</template>

<script setup lang="ts">
import type { FormInst } from 'naive-ui'

import * as widgets from './widgets'


const props = withDefaults(defineProps<{
  modelValue: any
  labelPosition?: 'left' | 'top'
  formLists: any[]
}>(), {
  labelPosition: 'top',
  formLists: () => []
})
const emit = defineEmits<{
  (event: 'update:modelValue', value: any): void
}>()
const formRef =  ref<FormInst | null>(null)
const formData = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  }
})
const formRules = ref<any>({})
const getWidgetByName = (name: string) => {
  return (widgets as any)[name]
}
const validate = async () => {
  await formRef.value?.validate()
}

watch(
  () => props.formLists,
  async (value) => {
    formRules.value = value?.reduce((prev: any, item: any) => {
      formData.value[item.props.field] = undefined
      if (item.props.isRequired) {
        prev[item.props.field] = [
          {
            required: true,
            message: '必填项不能为空',
            trigger: 'blur'
          }
        ]
      }
      return prev
    }, {})
    setTimeout(() => {
      formRef.value?.restoreValidation()
    })
  }
)

defineExpose({
  validate
})
</script>
