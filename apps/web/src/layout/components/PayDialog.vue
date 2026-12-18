<script setup lang="ts">
import type { CountdownInst } from "naive-ui";
import {
  NModal,
  NSpin,
  NCountdown,
  useMessage,
} from "naive-ui";
import { computed, ref, watch } from "vue";
import {
  CloseOutline,
  TimeOutline,
  CheckmarkCircle,
  CardOutline,
  QrCodeOutline,
  LogoWechat,
  LogoAlipay,
  FlashOutline,
  InfiniteOutline,
  LockOpenOutline
} from "@vicons/ionicons5"; // 引入 Ionicons 图标
import { useAuthStore, useGlobalStore, useAppStore } from "@/store";
import { useBasicLayout } from "@/hooks/useBasicLayout";
import { getWechatPaymentParameters, invokeWechatPayment, resolveWechatPayType, type WechatPaymentParameters } from "@/views/pay/wechatPayment";
import { fetchOrderBuyAPI, fetchOrderQueryAPI } from "@/api/order";

import type { ResData } from "@/api/types";
import QRCode from "@/components/common/QRCode/index.vue";
import alipayIcon from "@/assets/alipay.png";
import wxpayIcon from "@/assets/wxpay.png";
import useModelWidth from "@/useHooks/useModelWidth";

// 定义 Props
interface Props {
  visible: boolean;
}
defineProps<Props>();

const { isMobile } = useBasicLayout();
const authStore = useAuthStore();
const appStore = useAppStore();
const useGlobal = useGlobalStore();
const POLL_INTERVAL = 1000;
const ms = useMessage();

// 状态变量
const active = ref(true);
const payType = ref<string>("");
const orderId = ref("");
const url_qrcode = ref("");
const qrCodeloading = ref(true);
const redirectloading = ref(true);
const redirectUrl = ref("");
const countdownRef = ref<CountdownInst | null>();
const bridgePayment = ref<WechatPaymentParameters>();
let paymentRequest = 0;
let timer: any;

// 计算属性：当前语言
const isEnglish = computed(() => appStore.language === 'en-US')

// 获取多语言配置
function getPkgName(item: any) {
  if (isEnglish.value && item?.name_en) return item.name_en
  return item?.name || '套餐充值'
}

function getPkgDes(item: any) {
  if (isEnglish.value && item?.des_en) return item.des_en
  return item?.des || ''
}

// 计算属性：支付平台配置
const payPlatform = computed(() => {
  const { payHupiStatus, payEpayStatus, payMpayStatus, payWechatStatus, payStripeStatus } = authStore.globalConfig;
  if (Number(payWechatStatus) === 1) return "wechat";
  if (Number(payStripeStatus) === 1) return "stripe";
  if (Number(payEpayStatus) === 1) return "epay";
  if (Number(payMpayStatus) === 1) return "mpay";
  if (Number(payHupiStatus) === 1) return "hupi";
  return null;
});

// 计算属性：生成支付方式列表
const payTypes = computed(() => {
  const { payWechatStatus, payStripeStatus, payEpayChannel, payEpayStatus, payMpayStatus, payMpayChannel } = authStore.globalConfig;
  const list = [];

  // 微信原生
  if (Number(payWechatStatus) === 1) {
     list.push({ label: "微信支付", value: "wxpay", icon: wxpayIcon, platform: 'wechat' })
  }

  // Stripe
  if (Number(payStripeStatus) === 1) {
     list.push({ label: "Credit Card", value: "stripe", icon: '', platform: 'stripe' })
  }

  // 易支付 (Epay)
  if (Number(payEpayStatus) === 1) {
     const channels = payEpayChannel ? JSON.parse(payEpayChannel) : [];
     if(channels.includes('wxpay')) list.push({ label: "微信支付", value: "wxpay", icon: wxpayIcon, platform: 'epay' })
     if(channels.includes('alipay')) list.push({ label: "支付宝支付", value: "alipay", icon: alipayIcon, platform: 'epay' })
  }

  // 码支付 (Mpay)
   if (Number(payMpayStatus) === 1) {
     const channels = payMpayChannel ? JSON.parse(payMpayChannel) : [];
     if(channels.includes('wxpay')) list.push({ label: "微信支付", value: "wxpay", icon: wxpayIcon, platform: 'mpay' })
     if(channels.includes('alipay')) list.push({ label: "支付宝支付", value: "alipay", icon: alipayIcon, platform: 'mpay' })
  }

  return list;
});

// 是否是跳转支付
const isRedirectPay = computed(() => {
  const { payEpayApiPayUrl } = authStore.globalConfig;
  // 找到当前选中的支付方式对应的平台
  const selected = payTypes.value.find(item => item.value === payType.value);
  const currentPlatform = selected?.platform || payPlatform.value;

  return (
    (currentPlatform === "epay" && payEpayApiPayUrl?.includes("submit")) ||
    currentPlatform === "mpay" ||
    currentPlatform === "stripe"
  );
});

const orderInfo = computed(() => useGlobal?.orderInfo);

// 监听支付方式变化
watch(payType, (newVal) => {
  if (newVal) {
    getQrCode();
    countdownRef.value?.reset();
  }
});

// 获取支付二维码/链接
async function getQrCode() {
  if (!payType.value) return;
  const request = ++paymentRequest;
  bridgePayment.value = undefined;
  orderId.value = "";
  url_qrcode.value = "";

  !isRedirectPay.value && (qrCodeloading.value = true);
  isRedirectPay.value && (redirectloading.value = true);

  let qsPayType = payType.value;
  const selectedType = payTypes.value.find(t => t.value === payType.value);
  const platform = selectedType?.platform || payPlatform.value;

  if (platform === "wechat")
    qsPayType = resolveWechatPayType(authStore.userInfo?.canUseWechatJsapiPay);

  try {
    const res: ResData = await fetchOrderBuyAPI({
      goodsId: orderInfo.value.pkgInfo.id,
      payType: qsPayType,
      payPlatform: platform
    });
    if (request !== paymentRequest) return;
    const { data, success, message } = res;
    if (!success) {
      qrCodeloading.value = false;
      redirectloading.value = false;
      return ms.error(message);
    }

    const { url_qrcode: code, orderId: id, redirectUrl: url } = data;
    if (qsPayType === "jsapi") bridgePayment.value = getWechatPaymentParameters(data);
    redirectUrl.value = url;
    orderId.value = id;
    url_qrcode.value = code;
    qrCodeloading.value = false;
    redirectloading.value = false;
  } catch (error) {
    if (request !== paymentRequest) return;
    ms.error(error instanceof Error ? error.message : '创建支付订单失败');
    useGlobal.updatePayDialog(false);
    qrCodeloading.value = false;
    redirectloading.value = false;
  }
}

async function payWithBridge() {
  if (!bridgePayment.value) return;
  try {
    if (await invokeWechatPayment(bridgePayment.value)) await queryOrderStatus();
    else ms.warning('支付未完成');
  } catch (error) {
    ms.error(error instanceof Error ? error.message : '发起微信支付失败');
  }
}

// 轮询查询订单状态
const queryOrderStatus = async () => {
  if (!orderId.value) return;
  const result: ResData = await fetchOrderQueryAPI({ orderId: orderId.value });
  const { success, data } = result;
  if (success && data.status === 1) {
      clearInterval(timer);
      ms.success("恭喜你支付成功、祝您使用愉快！");
      active.value = false;
      authStore.getUserInfo();
      setTimeout(() => {
        useGlobal.updatePayDialog(false);
      }, 2000);
  }
};

// 打开弹窗逻辑
async function handleOpenDialog() {
  if(payTypes.value.length > 0){
      payType.value = payTypes.value[0].value;
  }
  timer = setInterval(() => {
    queryOrderStatus();
  }, POLL_INTERVAL);
}

// 关闭弹窗逻辑
function handleCloseDialog() {
  paymentRequest++;
  bridgePayment.value = undefined;
  orderId.value = "";
  payType.value = "";
  useGlobal.updateOrderInfo({});
  clearInterval(timer);
}

// 跳转支付
function handleRedPay() {
  if(redirectUrl.value) window.open(redirectUrl.value);
}

// 倒计时结束
function handleFinish() {
  ms.error("支付超时，请重新下单!");
  clearInterval(timer);
  useGlobal.updatePayDialog(false);
}

const modelWidth = useModelWidth(800); // 调整宽度适配新UI
</script>

<template>
  <NModal
    :show="visible"
    class="!bg-transparent !shadow-none"
    :on-after-enter="handleOpenDialog"
    :on-after-leave="handleCloseDialog"
  >
    <!-- 主容器：使用 Flex 布局实现左右分栏 -->
    <div
      class="relative bg-[#141416] rounded-2xl shadow-2xl border border-gray-800 overflow-hidden flex flex-col md:flex-row transition-all duration-300"
      :style="{ width: isMobile ? '95vw' : '800px', height: isMobile ? 'auto' : '500px' }"
    >

        <!-- 关闭按钮 -->
        <button
          class="close-btn"
          @click="useGlobal.updatePayDialog(false)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M18 6L6 18M6 6l12 12"></path>
          </svg>
        </button>

        <!-- 左侧：订单详情 (深色背景) -->
        <div class="w-full md:w-5/12 bg-[#1A1A1D] p-6 md:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-gray-800">
            <div>
                <h3 class="text-gray-500 text-xs uppercase tracking-wider mb-2 font-bold">Order Summary</h3>

                <!-- 套餐名 -->
                <div class="mb-1 text-[#edcf83] font-medium text-sm">
                    {{ getPkgName(orderInfo.pkgInfo) }}
                </div>
                <!-- 价格 -->
                <div class="flex items-baseline gap-1 text-white mb-6">
                    <span class="text-2xl font-bold">¥</span>
                    <span class="text-4xl font-bold tracking-tight">{{ orderInfo.pkgInfo?.price }}</span>
                </div>

                <!-- 权益列表 / 描述 -->
                <!-- 将 v-html 的内容稍微美化一下，或者显示一些默认权益 -->
                <div class="mt-4 flex-1 overflow-hidden">
                  <div class="p-3 bg-white/5 rounded-lg border border-white/5 h-full overflow-y-auto no-scrollbar">
                      <!-- 这里的 html-content 类名保持不变 -->
                      <div
                          class="text-gray-300 text-sm leading-relaxed html-content"
                          v-safe-html="getPkgDes(orderInfo.pkgInfo)"
                      ></div>
                  </div>
              </div>
            </div>

            <div class="hidden md:block text-xs text-gray-600 mt-8">
               <div class="flex items-center gap-1">
                 <LockOpenOutline class="w-3 h-3" />
                 <span>安全支付加密处理</span>
               </div>
            </div>
        </div>

        <!-- 右侧：支付操作 -->
        <div class="w-full md:w-7/12 p-6 md:p-8 flex flex-col items-center justify-center bg-[#141416] relative">

            <!-- 倒计时胶囊 -->
            <div class="flex items-center gap-2 text-orange-500 bg-orange-500/10 px-3 py-1.5 rounded-full mb-6 border border-orange-500/20">
                <TimeOutline class="w-4 h-4" />
                <div class="text-sm font-mono font-bold pt-0.5">
                    <NCountdown
                        ref="countdownRef"
                        :active="active"
                        :duration="300 * 1000"
                        :on-finish="handleFinish"
                        :render="({ minutes, seconds }) => `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`"
                    />
                </div>
                <span class="text-xs text-orange-400/80">后失效</span>
            </div>

            <!-- 核心交互区 -->
            <div class="w-full flex-1 flex flex-col items-center justify-center min-h-[220px]">

                <!-- Loading 状态 -->
                <div v-if="(qrCodeloading && !isRedirectPay) || (redirectloading && isRedirectPay)" class="flex flex-col items-center gap-3">
                   <NSpin size="large" stroke="#edcf83" />
                   <span class="text-gray-500 text-xs">正在创建安全支付链接...</span>
                </div>

                <button v-if="bridgePayment && !qrCodeloading" type="button"
                    class="px-8 py-3 bg-[#edcf83] text-black font-bold rounded-xl"
                    @click="payWithBridge">微信支付</button>

                <!-- 1. 二维码支付模式 (Epay/Wechat) -->
                <div v-if="!bridgePayment && !isRedirectPay && !qrCodeloading && payPlatform !== 'hupi'" class="relative group">
                    <div class="absolute -inset-1 bg-gradient-to-r from-[#edcf83] to-blue-500 rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
                    <div class="relative bg-white p-3 rounded-xl shadow-lg">
                         <QRCode :value="url_qrcode" :size="180" />

                         <!-- 中间 Logo 遮罩 -->
                         <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div class="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-md">
                                <img v-if="payType === 'wxpay'" :src="wxpayIcon" class="w-6 h-6" />
                                <img v-else-if="payType === 'alipay'" :src="alipayIcon" class="w-6 h-6" />
                                <QrCodeOutline v-else class="w-6 h-6 text-black" />
                            </div>
                         </div>
                    </div>
                    <p class="text-gray-500 text-xs text-center mt-4">请使用手机扫码完成支付</p>
                </div>

                <!-- 2. Hupi iframe 模式 -->
                <div v-if="payPlatform === 'hupi' && !qrCodeloading" class="bg-white p-2 rounded-lg">
                    <iframe class="w-[200px] h-[200px]" :src="url_qrcode" frameborder="0" />
                </div>

                <!-- 3. 跳转支付模式 (Stripe/Mpay/Redirect) -->
                <div v-if="isRedirectPay && !redirectloading" class="flex flex-col items-center text-center">
                    <div class="w-20 h-20 bg-[#27272A] rounded-full flex items-center justify-center mb-4 border border-gray-700">
                        <CardOutline v-if="payType === 'stripe'" class="w-8 h-8 text-[#edcf83]" />
                        <FlashOutline v-else class="w-8 h-8 text-yellow-500" />
                    </div>
                    <h4 class="text-white font-bold mb-2">需要跳转支付</h4>
                    <p class="text-gray-500 text-xs mb-6 max-w-[200px]">我们将引导您前往 {{ payType === 'stripe' ? 'Stripe' : '支付平台' }} 安全结算页面</p>

                    <button
                        @click="handleRedPay"
                        class="px-8 py-3 bg-[#edcf83] hover:bg-[#f6dda0] text-black font-bold rounded-xl shadow-[0_0_15px_rgba(237,207,131,0.3)] transition-all transform active:scale-95 flex items-center gap-2"
                    >
                        <span>立即支付</span>
                        <FlashOutline class="w-4 h-4" />
                    </button>
                </div>

            </div>

            <!-- 支付方式选择器 (底部) -->
            <div class="w-full mt-6 bg-[#1A1A1D] p-1.5 rounded-xl flex gap-1 overflow-x-auto no-scrollbar">
                 <button
                    v-for="pay in payTypes"
                    :key="pay.value"
                    @click="payType = pay.value"
                    class="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg transition-all whitespace-nowrap min-w-[100px]"
                    :class="payType === pay.value ? 'bg-[#27272A] text-white shadow-md border border-gray-700' : 'text-gray-500 hover:text-gray-300'"
                 >
                    <!-- 图标处理 -->
                    <img v-if="pay.icon" :src="pay.icon" class="w-4 h-4 object-contain" />
                    <CardOutline v-else-if="pay.value === 'stripe'" class="w-4 h-4" />
                    <span class="text-sm font-medium">{{ pay.label }}</span>
                    <!-- 选中标记 -->
                    <CheckmarkCircle v-if="payType === pay.value" class="w-3 h-3 text-[#edcf83] ml-1" />
                 </button>
            </div>

        </div>
    </div>
  </NModal>
</template>

<style scoped>
/* Close Button style from ActivityDialog */
.close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.05);
  border: none;
  border-radius: 50%;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  z-index: 50;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  transform: rotate(90deg);
}

/* 隐藏滚动条但保留功能 */
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

/* 强制重写传入的 html 描述样式 */
:deep(.html-content) {
    color: #9ca3af; /* 统一文字颜色 */
    font-size: 13px; /* 稍微调小一点，更精致 */
    line-height: 1.6; /* 增加行高，让文字不挤 */
    text-align: left; /* 强制左对齐 */
}

/* 针对段落 <p> 的样式优化 */
:deep(.html-content p) {
    margin-bottom: 8px; /* 段落间距 */

    /* 核心修复：悬挂缩进技巧 */
    /* 如果你的文字是以 • 或 √ 开头的纯文本，这会让第二行文字对齐第一行文字，而不是对齐符号 */
    padding-left: 1em;
    text-indent: -1em;
}

/* 针对列表 <ul> <li> 的样式优化 (以防后端返回的是列表标签) */
:deep(.html-content ul) {
    padding-left: 1.2em;
    list-style-type: disc;
    margin-bottom: 8px;
}
:deep(.html-content li) {
    margin-bottom: 4px;
}
</style>