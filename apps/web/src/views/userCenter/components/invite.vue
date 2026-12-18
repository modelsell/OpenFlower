<script setup lang="ts">
import {
  NAvatar,
  NButton,
  NCard,
  NDataTable,
  NGrid,
  NGridItem,
  NSpace,
  useMessage,
} from "naive-ui"
import { computed, h, onMounted, reactive, ref } from "vue"
import clipboard3 from "vue-clipboard3"
import { useBasicLayout } from "@/hooks/useBasicLayout"
import { useAuthStore } from "@/store"
import { fetchGenInviteCodeAPI, fetchGetInviteRecordAPI } from "@/api/user"
import type { ResData } from "@/api/types"
const { toClipboard } = clipboard3()

const authStore = useAuthStore()
const inviteCode = computed(() => authStore.userInfo.inviteCode)
const globalConfig = computed(() => authStore.globalConfig)
const { isMobile } = useBasicLayout()
const ms = useMessage()
const regLoading = ref(false)

interface InviteRecord {
  avatar: string
  email: string
  username: string
  status: number
  createdAt: Date
}

const paginationReg = reactive({
  page: 1,
  pageSize: 10,
  showSizePicker: true,
  pageSizes: [10, 20, 50],
  onChange: (page: number) => {
    paginationReg.page = page
    queryInviteRecord()
  },
  onUpdatePageSize: (pageSize: number) => {
    paginationReg.pageSize = pageSize
    paginationReg.page = 1
    queryInviteRecord()
  },
})

const columns = computed(() => {
  return [
    {
      title: "头像",
      key: "avatar",
      render(row: InviteRecord) {
        return h(NAvatar, {
          src: row.avatar,
          size: "small",
          round: true,
        })
      },
    },
    {
      title: "用户名称",
      key: "username",
    },
    {
      title: "用户邮箱",
      key: "email",
    },
    {
      title: "受邀人状态",
      key: "status",
      render(row: InviteRecord) {
        return h(
          NButton,
          {
            type: row.status === 1 ? "primary" : "error",
            size: "small",
            round: true,
            quaternary: true,
          },
          {
            default: () => (row.status === 1 ? "已认证" : "未激活"),
          }
        )
      },
    },
    {
      title: "邀请时间",
      key: "createdAt",
      render(row: InviteRecord) {
        return h(
          "div",
          {
            style: {
              fontSize: "12px",
              color: "#999",
            },
          },
          () => row.createdAt
        )
      },
    },
    {
      title: "获得奖励状态",
      key: "status",
      render(row: InviteRecord) {
        return h(
          NButton,
          {
            type: row.status === 1 ? "success" : "warning",
            size: "small",
            round: true,
            quaternary: true,
          },
          {
            default: () =>
              row.status === 1 ? "已领取邀请奖励" : "等待受邀人确认",
          }
        )
      },
    },
  ]
})

const data = ref([])

async function genMyInviteCode() {
  const res: ResData = await fetchGenInviteCodeAPI()
  if (!res.data) return ms.error(res.message)
  ms.success("生成邀请链接成功")
  authStore.getUserInfo()
}

async function queryInviteRecord() {
  try {
    regLoading.value = true
    const res: ResData = await fetchGetInviteRecordAPI({
      page: paginationReg.page,
      size: paginationReg.pageSize,
    })
    data.value = res.data.rows
    regLoading.value = false
  } catch (error) {
    regLoading.value = false
  }
}

async function copyInviteCode() {
  if (!inviteCode.value) return ms.error("请先生成您的专属邀请链接！")
  const path = `${window.location.href}?inVitecode=${inviteCode.value}`
  try {
    await toClipboard(path)
    ms.success("复制专属邀请链接成功！")
  } catch (error) {
    ms.error("当前设置不支持自动复制、手动复制吧！")
  }
}

onMounted(() => {
  queryInviteRecord()
})
</script>

<template>
  <div
    class="flex w-full h-full flex-col primaryRadius bg-[#fff] dark:bg-[#1C1E24] p-6 gap-4"
  >
    <div class="font-bold">邀请好友</div>
    <!-- 推广链接 -->
    <div class="flex" :class="`${isMobile ? '!w-[100%]' : 'w-[40%]'}`">
      <n-input-group class="!w-full">
        <n-button> 邀请码 </n-button>
        <n-input
          placeholder="推广链接"
          readonly
          v-model:value="inviteCode"
          :class="`${isMobile ? '!w-[100%]' : '!min-w-[300px]'}`"
        />
        <n-button
          type="primary"
          @click="
            () => {
              inviteCode ? copyInviteCode() : genMyInviteCode()
            }
          "
          >{{ inviteCode ? "复制专属邀请链接" : "申请邀请码" }}
        </n-button>
      </n-input-group>
    </div>
    <div class="flex tracking-[1px]">
      <span
        >邀请一位用户赠送{{
          globalConfig.inviteGiveSendDrawMjCount
        }}
        {{ globalConfig.mjDrawName }}</span
      >
      <span
        >，收到邀请用户获得{{
          globalConfig.invitedGuestSendDrawMjCount
        }}
        {{ globalConfig.mjDrawName }}</span
      >
    </div>
    <div class="font-bold">邀请列表</div>
    <NDataTable
      :loading="regLoading"
      :remote="true"
      pagination-behavior-on-filter="first"
      class="min-h-[350px]"
      :columns="columns"
      :data="data"
      :pagination="paginationReg"
      :scroll-x="500"
    />
  </div>
</template>
