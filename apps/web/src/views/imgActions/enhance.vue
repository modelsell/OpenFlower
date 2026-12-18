<script setup lang="ts">
import {} from 'vue'
import imgActionsTemp from './components/imgActionsTemp.vue'
import WishUpload from '@/components/common/WishUpload.vue'
import ImgActionsApi from '@/api/imgActions'

const imgTemp = ref<InstanceType<typeof imgActionsTemp>>()
import { useMessage } from 'naive-ui'

const message = useMessage()
const fileUrl = ref<string>('')
const outputQuality = ref<number>(80)
const outputFormat = ref<'jpg' | 'png' | 'JPG' | 'PNG'>('jpg')

const createTask = async () => {
  if (!fileUrl.value) {
    message.error('请上传图片')
    return
  }
  await ImgActionsApi.addEnhance(
    fileUrl.value,
    outputQuality.value,
    outputFormat.value
  )
  fileUrl.value = ''
  imgTemp.value?.findList()
}
</script>

<template>
  <imgActionsTemp ref="imgTemp" @createTask="createTask" show-fixed-img>
    <template #slider>
      <div class="flex flex-col space-y-[25px] w-full">
        <!-- 输出质量设置 -->
        <div class="flex items-center text-[#828791] text-[12px] space-x-[5px]">
          <span>输出质量</span>
          <n-tooltip>
            <template #trigger>
              <SvgIcon icon="tabler:message-report" />
            </template>
            <span>1-100之间的值，越大质量越好</span>
          </n-tooltip>
        </div>
        <n-slider
          v-model:value="outputQuality"
          :min="1"
          :max="100"
          :step="1"
          :tooltip="true"
        />

        <!-- 输出格式选择 -->
        <div class="flex items-center text-[#828791] text-[12px] space-x-[5px]">
          <span>输出格式</span>
          <n-tooltip>
            <template #trigger>
              <SvgIcon icon="tabler:message-report" />
            </template>
            <span>选择输出图片格式</span>
          </n-tooltip>
        </div>
        <n-radio-group v-model:value="outputFormat">
          <n-space>
            <n-radio value="jpg">JPG</n-radio>
            <n-radio value="png">PNG</n-radio>
          </n-space>
        </n-radio-group>

        <!-- 上传图片区域 -->
        <div class="flex items-center text-[#828791] text-[12px] space-x-[5px]">
          <span>上传图片</span>
          <n-tooltip>
            <template #trigger>
              <SvgIcon icon="tabler:message-report" />
            </template>
            <span>支持jpg、png、jpeg格式</span>
          </n-tooltip>
        </div>
        <div
          class="flex w-full justify-center items-center bg-[#F5F6F8] dark:bg-[#353944] h-[350px] primaryRadius cursor-pointer"
        >
          <WishUpload
            v-model:url="fileUrl"
            :max="1"
            customStyle
            :showUpload="!fileUrl"
          >
            <template #content>
              <div class="flex w-full h-full justify-center items-center">
                <SvgIcon class="text-[25px]" icon="tabler:cloud-upload" />
              </div>
            </template>
            <template #priview>
              <div class="flex w-full h-full justify-center items-center">
                <n-image :src="fileUrl" />
              </div>
            </template>
          </WishUpload>
        </div>
      </div>
    </template>
  </imgActionsTemp>
</template>