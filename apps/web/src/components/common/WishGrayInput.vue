<script setup lang="ts">
import {} from "vue";

withDefaults(
  defineProps<{
    max?: number;
    placeholder?: string;
    title?: string;
    tips?: string;
    type?: 'text' | 'textarea';
    inputHeight?: number;
  }>(),
  {
    max: 2000,
    type: 'textarea',
    inputHeight: 70,
  }
);
const value = defineModel("value", {
  type: String,
  default: "",
});
</script>
<template>
  <div class="flex flex-col space-y-[10px]">
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-2" v-if="tips || title">
          <span v-if="title" class="text-[12px] text-[#828791] font-bold">{{
            title
          }}</span>
          <NTooltip v-if="tips" trigger="hover" placement="top">
            <template #trigger>
              <SvgIcon class="text-[#828791]" icon="tabler:message-report" />
            </template>
            {{ tips }}
          </NTooltip>
        </div>

        <div class="flex text-[12px]">
            <slot name="subTitle" />
        </div>
    </div>
    <div
      class="flex bg-[#F5F6F8] dark:bg-[#353944] flex-col primaryRadius overflow-hidden"
    >
      <n-input
        :type="type"
        v-model:value="value"
        :placeholder="placeholder || `请输入`"
        round
        clearable
        :bordered="false"
        maxlength="2000"
        class="wish-gray-input !bg-[transparent]"
        :style="type === 'textarea' ? { minHeight: `${inputHeight}px` } : undefined"
        :autosize="type === 'textarea' ? { minRows: 2, maxRows: 5 } : undefined"
      />
      <WishDrivider v-if="type === 'textarea'" />
      <div
        v-if="type === 'textarea'"
        class="flex items-center text-[#757B86] p-[10px] pt-[0] justify-between text-[12px]"
      >
        <div class="flex items-center space-x-[15px]">
          <slot name="default" />
        </div>
        <div class="flex items-center space-x-[15px]">
          <span class="flex items-center space-x-[5px]">
            {{ value.length }}/{{ max }}
          </span>
          <span class="flex items-center space-x-[5px] cursor-pointer">
            <n-popconfirm @positive-click="value = ''">
              <template #trigger> 清空 </template>
              确认清空吗?
            </n-popconfirm>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped lang="less">
.wish-gray-input:not(.n-input--textarea) { min-height: 44px; }
</style>
