<script setup lang="ts">
import {} from "vue"
import { clearUpAllModeDataCate } from "@/utils/wishCommon"
import WishScrollBar from "@/components/common/WishScrollBar.vue"
import useWinInfo from "@/hooks/useWinInfo"
import WishDrivider from "@/components/common/WishDrivider.vue"
import { resolveLobeIconUrl } from '@/utils/lobeIcon'
const { winWidth } = useWinInfo()
const props = defineProps<{
  modelName: string | undefined
  modelListData: Tp.ModelListRspType | undefined
  show: boolean
}>()
const $emits = defineEmits(["update:show", "upModeCall"])
const modalShow = defineModel("show", {
  type: Boolean,
  default: false,
})

const modelWidth = computed(() => {
  if (winWidth.value > 700) {
    return 900
  }
  if (winWidth.value < 500) {
    return winWidth.value - 20
  }
  return winWidth.value - 50
})
const modelCateWidth = computed(() => {
  return modelWidth.value - 50
})
const modelsCate = computed(() => {
  const allCate = [
    {
      id: -1,
      name: "全部",
      icon: "",
    },
    ...clearUpAllModeDataCate(props.modelListData).allCate,
  ]
  console.log("allCate", allCate)
  return allCate
})
const renderModelList = computed(() => {
  const allModel = clearUpAllModeDataCate(props.modelListData, true).allModel
  console.log("allModel", allModel)
  if (activeCateId.value === -1) {
    return allModel
  }
  return allModel.filter(
    (tar) => Number(tar.childInfo?.category_id) == activeCateId.value
  )
})

const activeCateId = ref(-1)
const upModeCall = (val?: string) => {
  modalShow.value = false
  $emits("upModeCall", val)
}
</script>
<template>
  <n-modal
    title="模型选择"
    preset="card"
    v-model:show="modalShow"
    transform-origin="center"
    class="!h-[735px]"
    :style="{
      width: modelWidth + 'px',
    }"
  >
    <WishDrivider />
    <div class="w-full !h-[640px] overflow-hidden relative">
      <div
        class="primaryRadius !h-[50px] relative"
        :style="{
          width: modelCateWidth + 'px',
        }"
      >
        <WishScrollBar hideBg xScroll scrollH="50px">
          <div class="flex space-x-[20px] items-center !h-[50px]">
            <div
              :class="{
                '!border-[--primaryColor] text-[--primaryColor] ':
                  tar.id == activeCateId,
              }"
              class="cursor-pointer transition-all duration-300 hover:text-[--primaryColor] hover:!border-[--primaryColor] font-bold border-b-[2px] border-transparent whitespace-nowrap"
              @click="activeCateId = tar.id"
              v-for="(tar, i) in modelsCate"
              :key="i"
            >
              <span class="inline-flex items-center gap-2">
                <img v-if="resolveLobeIconUrl(tar.icon)" :src="resolveLobeIconUrl(tar.icon)" class="w-5 h-5 rounded" alt="" />
                {{ tar.name }}
              </span>
            </div>
          </div>
        </WishScrollBar>
      </div>
      <div class="h-[calc(100%-60px)]">
        <WishScrollBar hideBg>
          <n-grid
            :x-gap="12"
            :y-gap="12"
            cols="2 s:4 m:5 l:5 xl:5 2xl:5"
            responsive="screen"
          >
            <n-grid-item v-for="(tar, i) in renderModelList" :key="i">
              <div
                class="flex flex-col space-y-[5px] justify-center items-center"
              >
                <img
                  class="w-[100px] h-[100px]"
                  :src="resolveLobeIconUrl(tar.childInfo?.icon || tar.cateInfo?.icon)"
                  alt=""
                />

                <span class="font-bold">
                  <n-ellipsis class="!w-[160px] text-center">{{
                    tar.childInfo?.modelName
                  }}</n-ellipsis>
                </span>
                <div>
                  <n-tag :bordered="false" type="primary" size="small">{{
                    tar.cateInfo?.name
                  }}</n-tag>
                </div>
                <div
                  v-if="tar.childInfo?.maxModelTokens"
                  class="space-x-[5px] items-center flex"
                >
                  <n-tag :bordered="false" size="small">
                    <span class="text-[#7A808A]">{{
                      tar.childInfo.maxModelTokens / 1024 + "k"
                    }}</span> </n-tag
                  ><n-tag :bordered="false" size="small">
                    <span
                      class="flex items-center justify-center text-[#7A808A]"
                    >
                      <SvgIcon
                        class="pt-[1px] text-[15px] mr-[5px]"
                        v-if="tar.childInfo?.isMultimodal"
                        icon="mingcute:photo-album-line"
                      />
                      {{
                        tar.childInfo?.isArbitraryMultimodal
                          ? "任意多"
                          : tar.childInfo?.isMultimodal
                          ? "多"
                          : "非多"
                      }}模态
                    </span>
                  </n-tag>
                </div>
                <n-tag :bordered="false" type="info" size="small">支持用户自定义 API</n-tag>
                <div>
                  <n-button
                    @click="upModeCall(tar.childInfo?.model)"
                    v-if="tar.childInfo?.modelName != modelName"
                    type="primary"
                    class="text-black"
                    >切换</n-button
                  >
                  <n-button v-else disabled>
                    <span class="text-[--primaryColor] font-bold">
                      当前使用
                    </span>
                  </n-button>
                </div>
              </div>
            </n-grid-item>
          </n-grid>
        </WishScrollBar>
      </div>
    </div>
  </n-modal>
</template>
<style scoped lang="less">
//
</style>
