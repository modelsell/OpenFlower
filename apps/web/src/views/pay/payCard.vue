<script setup lang="ts">
import { useMessage } from "naive-ui"
import { computed } from "vue"
import { useAuthStore, useGlobalStoreWithOut } from "@/store"
import { useWechatPackagePayment } from '@/views/pay/wechatPayment'
import { useBasicLayout } from "@/hooks/useBasicLayout"
import WishScrollBar from "@/components/common/WishScrollBar.vue"

const globalConfig = computed(() => authStore.globalConfig)
const message = useMessage()
const { isMobile, isSmallLg } = useBasicLayout()
defineProps<{
  packageList: Pkg[]
  extendClass?: string
}>()


const authStore = useAuthStore()
const useGlobalStore = useGlobalStoreWithOut()
const payPlatform = computed(() => {
  const { payHupiStatus, payEpayStatus, payMpayStatus, payWechatStatus } =
    authStore.globalConfig

  if (Number(payWechatStatus) === 1) return "wechat"

  if (Number(payMpayStatus) === 1) return "mpay"

  if (Number(payHupiStatus) === 1) return "hupi"

  if (Number(payEpayStatus) === 1) return "epay"
  return null
})
const payChannel = computed(() => {
  const { payEpayChannel, payMpayChannel } = authStore.globalConfig
  if (payPlatform.value === "wechat") return ["wxpay"]

  if (payPlatform.value === "epay")
    return payEpayChannel ? JSON.parse(payEpayChannel) : []

  if (payPlatform.value === "mpay")
    return payMpayChannel ? JSON.parse(payMpayChannel) : []

  if (payPlatform.value === "hupi") return ["wxpay"]

  return []
})

interface Pkg {
  id: number
  name: string
  coverImg: string
  des: string
  days: number
  rechargeType: number
  model3Count: number
  model4Count: number
  drawMjCount: number
  expireDateCn: string
  createdAt: Date
  price: number
}
async function handlePayPkg(pkg: Pkg) {
  if (!payChannel.value.length) return message.warning("管理员还未开启支付！")
  handleBuyGoods(pkg)
}

const tryWechatPayment = useWechatPackagePayment()
async function handleBuyGoods(pkg: Pkg) {
  if (await tryWechatPayment(pkg.id, payPlatform.value)) return

  /* 其他场景打开支付窗口 */
  useGlobalStore.updateOrderInfo({ pkgInfo: { ...pkg, price: String(pkg.price) } })
  useGlobalStore.updateGoodsDialog(false)
  useGlobalStore.updatePayDialog(true)
}
</script>
<template>
  <div
    v-for="item in packageList"
    :key="item.id"
    class="border dark:border-[#ffffff17] h-[680px] primaryRadius card-item flex flex-col overflow-hidden"
    :class="`${extendClass} ${
      isMobile ? 'w-[100%]' : isSmallLg ? 'w-full' : 'max-w-[400px]'
    }`"
    @click="handlePayPkg(item)"
  >
    <div class="w-full primaryRadius relative p-3 !h-[150px] overflow-hidden">
      <img
        :src="item.coverImg"
        class="object-cover w-full cover primaryRadius"
        alt=""
      />
    </div>
    <div class="flex flex-col px-4 py-2 gap-2">
      <span class="font-bold text-[20px]"> {{ item.name }}</span>
       <!-- 价格 -->
       <div
        class="flex text-[--primaryColor] text-[15px] font-bold items-center"
      >
        <span>￥</span> <span class="text-[20px]">{{ item.price }}</span>
        <span class="text-[12px] font-normal pt-2 pl-1">元/ {{ item.days > 30 ? '年' : '月' }}</span>
      </div>

      <!-- 有效天数 -->
      <div class="text-[#7B7D80] items-center">
        <span v-if="item.days > 0" class="text-[--primaryColor] dark:text-[#fff] font-bold">约{{
          (item.price / item.days).toFixed(2)
        }}元每天</span>
        有效天数
        <span class="text-[#000] dark:text-[#fff] font-bold">{{
          item.days > 0 ? `${item.days} 天` : `永久`
        }}</span>
      </div>

      <!-- 模型表 -->
      <div
        class="flex p-4 bg-[#F7F7FA] dark:bg-[#353944] flex-col space-y-4 font-bold tracking-[1px] primaryRadius"
      >

        <div class="flex justify-between" v-show="item.drawMjCount">
          <span>获得</span>

          <span class="text-[--primaryColor]"
            >{{ item.drawMjCount || 0 }} {{ globalConfig.mjDrawName }}
            <!-- {{ globalConfig.clientIntegralIcon }} -->
          </span>
        </div>
      </div>
      <!-- 介绍 -->
      <div class="relative h-[225px]">
        <WishScrollBar>
          <p class="whitespace-normal" v-safe-html="item.des"></p>
        </WishScrollBar>
      </div>

      <n-button class="!h-[45px]" type="primary">立即购买 </n-button>
    </div>
  </div>
</template>

<style scoped></style>
