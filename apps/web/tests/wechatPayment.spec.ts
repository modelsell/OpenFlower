import { afterEach, describe, expect, it, vi } from 'vitest'
import { getWechatPaymentParameters, purchaseWechatPackage, resolveWechatPayType } from '../src/views/pay/wechatPayment'
import { fetchOrderBuyAPI } from '@/api/order'

vi.mock('@/api/order', () => ({ fetchOrderBuyAPI: vi.fn() }))
vi.mock('@/store', () => ({ useAuthStore: vi.fn(), useGlobalStoreWithOut: vi.fn() }))

const parameters = { appId: 'merchant-app', timeStamp: '123', nonceStr: 'nonce', package: 'prepay_id=example', signType: 'RSA', paySign: 'sample-signature' }
const bridge = () => ({
  invoke: vi.fn((_method, _parameters, callback) => callback({ err_msg: 'get_brand_wcpay_request:ok' })),
})

afterEach(() => {
  delete window.WeixinJSBridge
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('merchant WeChat payments', () => {
  it('selects JSAPI only for a supported payer in the embedded browser with its native bridge', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('MicroMessenger')
    expect(resolveWechatPayType(true)).toBe('native')
    window.WeixinJSBridge = bridge()
    expect(resolveWechatPayType(false)).toBe('native')
    expect(resolveWechatPayType()).toBe('native')
    expect(resolveWechatPayType(true)).toBe('jsapi')
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Firefox')
    expect(resolveWechatPayType(true)).toBe('native')
  })

  it('passes only the signed merchant fields to the native bridge', async () => {
    window.WeixinJSBridge = bridge()
    vi.mocked(fetchOrderBuyAPI).mockResolvedValue({ success: true, data: { status: 200, data: parameters, orderId: 'example' } })
    await expect(purchaseWechatPackage(9)).resolves.toBe(true)
    expect(fetchOrderBuyAPI).toHaveBeenCalledWith({ goodsId: 9, payPlatform: 'wechat', payType: 'jsapi' })
    expect(window.WeixinJSBridge.invoke).toHaveBeenCalledWith('getBrandWCPayRequest', parameters, expect.any(Function))
    expect(getWechatPaymentParameters({ ...parameters, orderId: 'example' })).toEqual(parameters)
  })

  it('does not invoke the payment bridge for an incomplete merchant response', async () => {
    window.WeixinJSBridge = bridge()
    vi.mocked(fetchOrderBuyAPI).mockResolvedValue({ success: true, data: { status: 400, data: {} } })
    await expect(purchaseWechatPackage(9)).rejects.toThrow('获取微信支付参数失败')
    expect(window.WeixinJSBridge.invoke).not.toHaveBeenCalled()
  })
})
