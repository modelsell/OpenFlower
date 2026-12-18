<script setup lang="ts">
import { NButton, NCard, NModal, NSkeleton, NSpace } from "naive-ui"
import { computed, ref } from "vue"
import { marked } from "marked"
import { useBasicLayout } from "@/hooks/useBasicLayout"
import { useAppStore, useGlobalStoreWithOut } from "@/store"
import { fetchGetGlobalNoticeAPI } from "@/api/global"
import WishScrollBar from "@/components/common/WishScrollBar.vue"
import WishDrivider from "@/components/common/WishDrivider.vue"
import SystemApi from "@/api/system"
import noticeInfo from "./noticeInfo.vue"
import Avatar from "@/views/chat/components/Message/Avatar.vue"
import { useToRefsAppStore } from "@/store/wishAppStore"

const { globalError } = useToRefsAppStore()
import type { ResData } from "@/api/types"
import { ss } from "@/utils/storage"
import useModelWidth from "@/useHooks/useModelWidth"
defineProps<Props>()

interface Props {
  visible: boolean
}

interface Notice {
  noticeInfo: string
  noticeTitle: string
}

const notice = ref<Notice>({
  noticeInfo: "",
  noticeTitle: "",
})

const appStore = useAppStore()
const useGlobalStore = useGlobalStoreWithOut()
const loading = ref(true)
const darkMode = computed(() => appStore.theme === "dark")
const { isMobile } = useBasicLayout()
const theme = computed(() => appStore.theme)

const html = computed(() => {
  if (!notice.value.noticeInfo) return ""
  return marked(notice.value.noticeInfo)
})

function handleCloseDialog() {
  loading.value = true
}

function handleClose() {
  useGlobalStore.updateNoticeDialog(false)
}

async function queryNotice() {
  const res: ResData = await fetchGetGlobalNoticeAPI()
  const { success, data } = res
  if (success) notice.value = data
}

const noticeArr = ref<Tp.NoticeRsp[]>([])
const activeNotice = ref<Tp.NoticeRsp>()
const activeMobileNotice = ref<Tp.NoticeRsp>()
async function openDrawerAfter() {
  await queryNotice()
  loading.value = false
  const resp = await SystemApi.getNotice()
  noticeArr.value = resp.data.rows
  activeNotice.value = noticeArr.value[0]
  if (isMobile.value) {
    activeMobileNotice.value = noticeArr.value[0]
  }
  console.log("noticeArr.value", noticeArr.value)
}

function handleReminder() {
  useGlobalStore.updateNoticeDialog(false)
  ss.set("showNotice", Date.now() + 24 * 60 * 60 * 1000)
}
const modelWidth = useModelWidth(1000)
onMounted(() => {
  openDrawerAfter()
})
</script>

<template>
  <NModal
    :show="visible"
    class="p-0 noticeDialog"
    :style="[
      {
        width: modelWidth,
      },
    ]"
    :on-after-enter="openDrawerAfter"
    :on-after-leave="handleCloseDialog"
  >
    <NSpace vertical>
      <NCard closable @close="handleClose">
        <template #header>
          <div v-if="loading" class="px-[20px]">
            <NSkeleton text width="30%" />
          </div>
          <template v-else>
            <div class="flex items-center space-x-[8px]">
              <SvgIcon icon="mingcute:bell-ringing-line" />
              <span class="text-xl">{{ notice.noticeTitle }}</span>
            </div>
          </template>
        </template>
        {{ globalError }}
        <div v-if="loading" class="px-[20px]">
          <NSkeleton text :repeat="10" />
        </div>
        <template v-else>
          <div
            class="flex w-full h-[60vh] relative px-[20px]"
            :class="[isMobile && 'flex-col']"
            v-if="noticeArr.length"
          >
            <div
              class="relative"
              :class="[isMobile ? 'w-full h-[100%]' : 'w-[200px]']"
            >
              <WishScrollBar hideBg>
                <div
                  class="flex flex-col space-y-[15px]"
                  v-if="!activeMobileNotice"
                >
                  <div
                    @click="
                      () => {
                        if (isMobile) {
                          activeMobileNotice = tar
                        } else {
                          activeNotice = tar
                        }
                      }
                    "
                    v-for="(tar, i) in noticeArr"
                    :key="i"
                    :class="[
                      activeNotice?.id === tar.id
                        ? 'bg-[--primarySecondColor] dark:bg-[#1C1E24]'
                        : 'bg-[#F7F7FA] dark:bg-[#353944]',
                    ]"
                    class="flex flex-col space-y-[5px] primaryRadius p-[8px] px-[10px] cursor-pointer hover:bg-[--primarySecondColor] hover:dark:bg-[] transition-all ease-linear duration-200"
                  >
                    <div class="flex space-x-[5px] items-center">
                      <Avatar />
                      <div class="flex flex-col space-y-[5px]">
                        <span class="font-bold">{{ tar.title }}</span>
                        <div class="flex space-x-[5px]">
                          <n-tag
                            size="tiny"
                            type="primary"
                            round
                            v-if="tar.id == noticeArr[0].id"
                          >
                            <SvgIcon icon="dashicons:sticky" />
                          </n-tag>
                          <n-tag
                            type="primary"
                            round
                            size="tiny"
                            v-for="(tag, tagI) in tar.tags.split(',')"
                            :key="tagI"
                          >
                            {{ tag }}
                          </n-tag>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <noticeInfo
                  v-if="activeMobileNotice && isMobile"
                  showClose
                  @close="activeMobileNotice = undefined"
                  :noticeInfo="activeMobileNotice"
                  :sticky-id="noticeArr[0].id"
                />
              </WishScrollBar>
            </div>
            <div
              class="w-[calc(100%-200px)] relative px-[15px]"
              v-if="!isMobile"
            >
              <WishScrollBar>
                <noticeInfo
                  :noticeInfo="activeNotice"
                  :sticky-id="noticeArr[0].id"
                />
              </WishScrollBar>
            </div>
          </div>
        </template>
        <!-- <div
					v-if="loading"
					class="px-[20px]">
					<NSkeleton
						text
						:repeat="10" />
				</div>
				<template v-else>
					<div
						:class="[darkMode ? 'text-[#fff]' : 'text-[#000]', 'pb-5']"
						:style="{ background: theme === 'dark' ? '#2c2c32' : '#fff' }"
						class="p-[20px] markdown-body markdown-body-generate max-h-[500px] overflow-y-auto overflow-x-hidden"
						v-safe-html="html" />
				</template> -->
        <div class="flex justify-end py-3 px-5 space-x-[5px]">
          <n-button
            v-if="isMobile && activeMobileNotice"
            type="primary"
            @click="activeMobileNotice = undefined"
          >
            <SvgIcon icon="mingcute:back-fill" class="text-[20px]" />
          </n-button>
          <NButton type="primary" @click="handleReminder">
            24小时不再提示
          </NButton>
        </div>
      </NCard>
      <NCard v-if="false" closable @close="handleClose">
        <template #header>
          <div v-if="loading" class="px-[20px]">
            <NSkeleton text width="30%" />
          </div>
          <template v-else>
            <div class="flex items-center space-x-[8px]">
              <SvgIcon icon="mingcute:bell-ringing-line" />
              <span class="text-xl">{{ notice.noticeTitle }}</span>
            </div>
          </template>
        </template>
        <div v-if="loading" class="px-[20px]">
          <NSkeleton text :repeat="10" />
        </div>
        <template v-else>
          <div
            class="w-full relative"
            :class="[isMobile ? '!h-[60vh]' : '!h-[80vh]']"
          >
            <WishScrollBar>
              <div class="p-6 py-6 flex flex-col space-y-[20px]">
                <div
                  class="flex flex-col space-y-[10px]"
                  v-for="(tar, i) in noticeArr"
                  :key="i"
                >
                  <div class="flex items-center space-x-[10px]">
                    <n-tag type="primary" round v-if="i == 0">
                      <SvgIcon icon="dashicons:sticky" />
                    </n-tag>
                    <div class="flex space-x-[10px]" v-if="tar.tags">
                      <n-tag
                        v-for="(tag, i) in tar.tags.split(',')"
                        :key="i"
                        type="primary"
                        size="medium"
                        :round="true"
                        >{{ tag }}</n-tag
                      >
                    </div>
                    <span class="text-[20px]">{{ tar.title }}</span>
                  </div>
                  <span>{{ tar.createdAt }}</span>
                  <span class="p-4">
                    <span v-safe-html="tar.content"></span>
                  </span>
                  <WishDrivider />
                </div>
              </div>
            </WishScrollBar>
          </div>
        </template>
        <!-- <div
					v-if="loading"
					class="px-[20px]">
					<NSkeleton
						text
						:repeat="10" />
				</div>
				<template v-else>
					<div
						:class="[darkMode ? 'text-[#fff]' : 'text-[#000]', 'pb-5']"
						:style="{ background: theme === 'dark' ? '#2c2c32' : '#fff' }"
						class="p-[20px] markdown-body markdown-body-generate max-h-[500px] overflow-y-auto overflow-x-hidden"
						v-safe-html="html" />
				</template> -->
        <div class="flex justify-end py-3 px-5">
          <NButton type="primary" @click="handleReminder">
            24小时不再提示
          </NButton>
        </div>
      </NCard>
    </NSpace>
  </NModal>
</template>

<style scoped>
/deep/ .n-card__content {
  padding: 0 !important;
}
</style>
