<template>


    <NRadioGroup v-bind="$attrs" v-model:value="value" class="flex">
              <NSpace
                justify="center"
                :size="isMobile ? 10 : 35"
                class="w-full"
              >
                <NRadio
                   v-for="(item, index) in options"
                 :key="item.value" :value="item.value">
                    {{ item .value}}
                </NRadio>
              </NSpace>
            </NRadioGroup>
</template>
<script setup lang="ts">
import { useBasicLayout } from "@/hooks/useBasicLayout";

import {
  NRadio,
  NRadioGroup,
  NSpace,
  useMessage,
} from "naive-ui";
interface Props {
  modelValue: string
  options: string[]
  defaultValue: string
}
const { isMobile } = useBasicLayout();
const chooseVal=ref('')
const options = computed(() => props.options.map(item => ({
  label: item,
  value: item
})))
const props = withDefaults(defineProps<Props>(), {})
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
.el-radio-group {
  :deep(.el-radio-button) {
    height: 36px;
    margin-bottom: 10px;
    margin-right: 13px;
    &.is-active {
      .el-radio-button__inner {
        @apply bg-primary-light-9 text-primary;
      }
    }
    .el-radio-button__inner {
      height: 36px;
      border-radius: 8px;
      border: 1px solid transparent;
      padding: 10px 16px;
      @apply bg-page text-tx-primary;
      box-shadow: none;
    }
  }
}
</style> -->
