<script setup lang="ts">
import {} from "vue";
// import avatarImg from "@/assets/avatar.png";
// import { useAuthStore } from "@/store";
import type { ResData } from "@/api/types";
import { downloadFileSimple } from "@/utils/wishCommon";
import { DelReplicateApi } from "@/api";
import {
  useMessage,
  NButton,
} from "naive-ui";
// import { removeImgUrl } from '@/utils/wishCommon'
import WishGridCard from "@/components/common/WishGridCard.vue";
import { useAuthStore } from "@/store";


const ms = useMessage();
const props = defineProps<{
  avatar?: string;
  prompt?: string;
  engPrompt?: string;
  img?: string;
  info: Tp.ReplicateInfo;
  list: Tp.ReplicateInfo[];
  sliderNum?: number;
}>();
const $emits = defineEmits<{
  (e: "touchImg", info: Tp.ReplicateInfo): void;
  (e: "queryData"): void;
}>();
/* 删除图片 */
async function handleDeleteDraw(item?: Tp.ReplicateInfo) {
  const { id } = item || props.info;
  const res: ResData = await DelReplicateApi(id);
  if (!res.success) return ms.error(res.message);
  ms.success("删除记录成功！");
  $emits("queryData");
}
// const authStore = useAuthStore();
const statusType = computed(() => {
  const { status } = props.info;
  if (status === 'starting') return "info";
  if (status === 'succeeded') return "primary";
  if (status === 'failed') return "error";
  return "info";
});
const typeModel = computed(() => {
  const { type } = props.info
  // ecommerce" | "realisticoutpainter" | "realistic"
  if(type=='ecommerce') return '虚拟试衣'
  if(type=='realisticoutpainter') return '图像扩展'
  if(type=='realistic') return '背景替换'
})


const drawState = reactive<{
  show: boolean;
  info: Tp.ReplicateInfo | null;
}>({
  show: false,
  info: null,
});
const state = ref({
  transform: 'scale(1) translateX(0px)',
})
watch(() => props.sliderNum, (info) => {
  // console.log('sliderNum', info);
  if (info == 4) {
      state.value={
        transform: 'scale(1) translateX(-5px)',
      }
  } else if (info == 5) {
      state.value={
        transform: 'scale(.75) translateX(-35px)',
      }
  } else if (info == 6) {
     state.value={
        transform: 'scale(.65) translateX(-85px)',
      }
  }
});


const touchImg = (info: Tp.ReplicateInfo) => {
  drawState.info = info;
  drawState.show = true;
};
const sreenWidth=ref(0)
const updateWidth=()=>{
  sreenWidth.value=window.innerWidth
  console.log('updateWidth',sreenWidth.value)
}
onMounted(()=>{
  updateWidth()
  window.addEventListener('resize',updateWidth)
})
onBeforeUnmount(()=>{
  window.removeEventListener('resize',updateWidth)
})
</script>
<template>
  <!-- 展示 -->
  <WishGridCard
    :is-error="info.status == 'failed'"
    :is-loading="info.status == 'starting'"
    :is-success="info.status == 'succeeded'"
    :img-src="info.image_url"
    :priview="true"
    @touch-img="touchImg(info)"
    :failedReason="info.failed_reason"
  >
  <!-- :class="[sreenWidth>=4?'scale-75':'']" -->
    <template #bottomRightContent>
      <div class="flex  gap-2 "
      :style="state">
        <n-button
        secondary
        v-if="statusType == 'primary'"
      >
        <div
          class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]"
        >
         模型来自: {{ typeModel }}
        </div>
      </n-button>
      <n-button
        @click="downloadFileSimple(info.image_url)"
        secondary
        v-if="statusType == 'primary'"
      >
        <div
          class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]"
        >
          <SvgIcon icon="mingcute:download-line" class="text-[18px]" />
          <span>下载</span>
        </div>
      </n-button>
      <n-popconfirm @positive-click="() => handleDeleteDraw()">
        <template #trigger>
          <n-button secondary>
            <div
              class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]"
            >
              <SvgIcon icon="mingcute:delete-2-line" class="text-[18px]" />
              <span>删除</span>
            </div>
          </n-button>
        </template>
        <span class="text-[black] dark:text-[white]">确认删除吗?</span>
      </n-popconfirm>
      </div>

    </template>
  </WishGridCard>


</template>
<style lang="less"></style>
