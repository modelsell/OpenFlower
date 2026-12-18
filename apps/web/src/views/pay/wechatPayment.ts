import { ref } from 'vue'
import { useMessage } from 'naive-ui'
import { useAuthStore, useGlobalStoreWithOut } from '@/store'
import { fetchOrderBuyAPI } from '@/api/order'
import type { ResData } from '@/api/types'

export interface WechatPaymentParameters {
  appId: string
  timeStamp: string
  nonceStr: string
  package: string
  signType: string
  paySign: string
}

interface PaymentBridge {
  invoke(
    method: 'getBrandWCPayRequest',
    parameters: WechatPaymentParameters,
    callback: (response: { err_msg: string }) => void,
  ): void
}

declare global {
  interface Window {
    WeixinJSBridge?: PaymentBridge
  }
}

export function resolveWechatPayType(canUseWechatJsapiPay?: boolean) {
  return canUseWechatJsapiPay === true && /MicroMessenger/i.test(navigator.userAgent) && window.WeixinJSBridge?.invoke
    ? 'jsapi'
    : 'native'
}

export function getWechatPaymentParameters(order: any): WechatPaymentParameters {
  const { appId, timeStamp, nonceStr, package: pkg, signType, paySign } = order?.data ?? order ?? {}
  if (![appId, timeStamp, nonceStr, pkg, signType, paySign].every(value => typeof value === 'string' && value.length > 0)) {
    throw new Error('获取微信支付参数失败')
  }
  return { appId, timeStamp, nonceStr, package: pkg, signType, paySign }
}

export function invokeWechatPayment(parameters: WechatPaymentParameters): Promise<boolean> {
  const bridge = window.WeixinJSBridge
  if (!bridge) return Promise.reject(new Error('微信支付组件暂不可用'))
  return new Promise(resolve => bridge.invoke('getBrandWCPayRequest', parameters, result => {
    resolve(result.err_msg === 'get_brand_wcpay_request:ok')
  }))
}

export async function purchaseWechatPackage(goodsId: number) {
  const response = await fetchOrderBuyAPI<ResData>({ goodsId, payPlatform: 'wechat', payType: 'jsapi' })
  if (!response.success) throw new Error(response.message || '创建微信订单失败')
  return invokeWechatPayment(getWechatPaymentParameters(response.data))
}

export function useWechatPackagePayment() {
  const authStore = useAuthStore()
  const globalStore = useGlobalStoreWithOut()
  const message = useMessage()
  const pending = ref(false)

  return async function tryWechatPayment(goodsId: number, platform: string | null) {
    if (platform !== 'wechat' || resolveWechatPayType(authStore.userInfo?.canUseWechatJsapiPay) !== 'jsapi') return false
    if (pending.value) return true
    pending.value = true
    try {
      if (await purchaseWechatPackage(goodsId)) {
        message.success('购买成功、祝您使用愉快!')
        await authStore.getUserInfo()
        globalStore.updateGoodsDialog(false)
      } else {
        message.warning('支付未完成')
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : '发起微信支付失败')
    } finally {
      pending.value = false
    }
    return true
  }
}
