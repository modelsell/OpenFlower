<script setup lang="ts">
import {} from "vue"
import imgActionsTemp from "./components/imgActionsTemp.vue"
import WishUpload from "@/components/common/WishUpload.vue"
import ImgActionsApi from "@/api/imgActions"
import { useAuthStore } from "@/store";
import { useRouter } from 'vue-router'

const router = useRouter()

const userisMember = useAuthStore().userBalance.expirationTime;
const imgTemp = ref<InstanceType<typeof imgActionsTemp>>()
import { useMessage } from "naive-ui"
import { useRoute } from 'vue-router'
const route = useRoute()

const message = useMessage()
const fileUrl = ref<string>("")
const createTask = async () => {

    // 判断用户是否为会员
    if (!userisMember) {
    // 跳转到会员开通页面
    router.push("/pay");
    message.warning('请先开通会员')
    return
  }


  if (!fileUrl.value) {
    message.error("请上传图片")
    return
  }



  await ImgActionsApi.addColorize(fileUrl.value)
  fileUrl.value = ""
  imgTemp.value?.findList()
}

const imageUrl = route.query.imageUrl;

onMounted(() => {
  if (typeof imageUrl === 'string' && imageUrl) {
    fileUrl.value = imageUrl  // 正确的赋值方式
  }
})

</script>
<template>
  <!-- 抠图 -->
  <imgActionsTemp ref="imgTemp" @createTask="createTask" show-fixed-img>
    <template #slider>
      <div class="flex flex-col space-y-[25px] w-full">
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
