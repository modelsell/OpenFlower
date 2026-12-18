<template>
  <!-- <ElSelect v-bind="$attrs" v-model="value">
    <ElOption
      v-for="(item, index) in options"
      :key="index"
      :label="item"
      :value="item"
    />
  </ElSelect> -->
	<NSelect
        v-bind="$attrs" v-model:value="value"
        :default-value="value"
        clearable
        :options="options" />
</template>

<script setup lang="ts">
import {NSelect} from 'naive-ui'
const props = withDefaults(
  defineProps<{
    defaultValue: string
    modelValue: any
    options: string[]
  }>(),
  {
    options: () => []
  }
)

const options = computed(() => props.options.map(item => ({
  label: item,
  value: item
})))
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
onBeforeMount(() => {
  if (props.defaultValue) {
    value.value = props.defaultValue
  }

})
</script>
<!-- <style lang="scss" scoped>
.el-select {
  width: 100%;
}
</style> -->
