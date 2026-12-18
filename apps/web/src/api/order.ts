import { get, post } from '@/utils/request'

/* order buy */
export function fetchOrderBuyAPI<T>(data: { goodsId: number; payType?: string; payPlatform?: string }) {
  return post<T>({
    url: '/order/buy',
    data,
  })
}

/* order query */
export function fetchOrderQueryAPI<T>(data: { orderId: string }) {
  return get<T>({
    url: '/order/queryByOrderId',
    data,
  })
}
