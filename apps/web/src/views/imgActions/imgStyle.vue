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
const styleUrl = ref<string>("")

// 预设的风格图片
const presetStyles = ref([
  { url: "", isUpload: true }, // 第一个位置用于上传
  { url: "https://img.aiggc.com/website/imgstyle/1.jpg?x-oss-process=image/resize,l_1000", name: "风景" },
  { url: "https://img.aiggc.com/website/imgstyle/2.jpg?x-oss-process=image/resize,l_1000", name: "色彩" },
  { url: "https://img.aiggc.com/website/imgstyle/3.jpg?x-oss-process=image/resize,l_1000", name: "油画" },
  { url: "https://img.aiggc.com/website/imgstyle/4.jpg?x-oss-process=image/resize,l_1000", name: "水彩" },
  { url: "https://img.aiggc.com/website/imgstyle/5.jpg?x-oss-process=image/resize,l_1000", name: "水彩" },
  { url: "https://img.aiggc.com/website/imgstyle/6.jpg?x-oss-process=image/resize,l_1000", name: "赛博朋克" },
  { url: "https://img.aiggc.com/website/imgstyle/7.jpg?x-oss-process=image/resize,l_1000", name: "动漫" },
  { url: "https://img.aiggc.com/website/imgstyle/8.jpg?x-oss-process=image/resize,l_1000", name: "油画" },
  { url: "https://img.aiggc.com/website/imgstyle/9.jpg?x-oss-process=image/resize,l_1000", name: "水彩" },
  { url: "https://img.aiggc.com/website/imgstyle/15.jpg?x-oss-process=image/resize,l_1000", name: "赛博朋克" },
  { url: "https://img.aiggc.com/website/imgstyle/16.jpg?x-oss-process=image/resize,l_1000", name: "动漫" },
  { url: "https://img.aiggc.com/website/imgstyle/10.jpg?x-oss-process=image/resize,l_1000", name: "素描" },
  { url: "https://img.aiggc.com/website/imgstyle/12.jpg?x-oss-process=image/resize,l_1000", name: "印象派" },
  { url: "https://img.aiggc.com/website/imgstyle/11.jpg?x-oss-process=image/resize,l_1000", name: "波普艺术" },
  { url: "https://img.aiggc.com/website/imgstyle/13.jpg?x-oss-process=image/resize,l_1000", name: "赛博朋克" },
  { url: "https://img.aiggc.com/website/imgstyle/14.jpg?x-oss-process=image/resize,l_1000", name: "动漫" },


])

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

  if (!styleUrl.value) {
    message.error("请选择或上传风格图片")
    return
  }

  fileUrl.value = fileUrl.value.replace("?x-oss-process=image/resize,l_1000", "")

  await ImgActionsApi.addImgStyle(fileUrl.value, styleUrl.value)
  fileUrl.value = ""
  styleUrl.value = ""
  imgTemp.value?.findList()
}

// 选择风格图片
const selectStyle = (style: typeof presetStyles.value[0]) => {
  if (style.isUpload) return
  styleUrl.value = style.url
}

const imageUrl = route.query.imageUrl;

onMounted(() => {
  if (imageUrl) {
    fileUrl.value = imageUrl as string  // 正确的赋值方式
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
        <div class="flex items-center text-[#828791] text-[12px] space-x-[5px] mt-4">
          <span>选择风格</span>
          <n-tooltip>
            <template #trigger>
              <SvgIcon icon="tabler:message-report" />
            </template>
            <span>选择一个风格或上传自定义风格图片</span>
          </n-tooltip>
        </div>

        <div class="grid grid-cols-3 gap-4">
          <div v-for="(style, index) in presetStyles" :key="index"
               class="relative aspect-square cursor-pointer primaryRadius"
               :class="{'border-2 border-[--primaryColor]': styleUrl === style.url}"
               @click="selectStyle(style)">
            <!-- 上传按钮位置 -->
            <template v-if="style.isUpload">
              <WishUpload
                v-model:url="styleUrl"
                :max="1"
                customStyle
                :showUpload="!styleUrl"
              >
                <template #content>
                  <div class="flex w-full h-full justify-center items-center">
                    <SvgIcon class="text-[25px]" icon="tabler:cloud-upload" />
                  </div>
                </template>
                <template #priview>
                  <div class="flex w-full h-full justify-center items-center">
                    <n-image :src="styleUrl" :object-fit="'cover'"/>
                  </div>
                </template>
              </WishUpload>
            </template>
            <!-- 预设风格图片 -->
            <template v-else>
              <div class="w-full h-full overflow-hidden">
                <n-image
                  :src="style.url"
                  :preview-disabled="true"
                  :object-fit="'cover'"
                />
              </div>
            </template>
          </div>
        </div>
      </div>
    </template>
  </imgActionsTemp>
</template>
