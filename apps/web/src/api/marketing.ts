import { get } from '@/utils/request'

export interface MarketingAsset {
  id: string
  type: 'image' | 'video'
  url: string
  thumbnail?: string
  copyText: string
  tags?: string[]
}

/* 获取营销素材列表 */
export function fetchMarketingAssetsAPI(): Promise<any> {
  return get({
    url: '/marketing/assets',
  })
}
