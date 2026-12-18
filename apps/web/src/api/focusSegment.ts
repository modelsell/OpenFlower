import post from '@/utils/request'

/**
 * 焦点编辑：语义分割识别
 * 调用后端 Qwen3-VL 对图片进行 Grounding 语义识别，返回点击坐标处的语义标签列表。
 * 每个标签附带 bbox（可选）：0-1000 千分位相对坐标 [x1, y1, x2, y2]，除以 10 可得 CSS 百分比。
 */
export function apiFocusSegment(data: {
  imageUrl: string
  relX: number
  relY: number
  canvasId?: string
}) {
  return post<{
    segments: {
      id: string
      label: string
      /** Qwen3-VL 返回的千分位 bbox 坐标 [x1, y1, x2, y2]（0-1000），除以 10 得 CSS 百分比 */
      bbox?: [number, number, number, number]
      maskUrl?: string
    }[]
  }>({
    url: '/picWish/focusSegment',
    data,
  })
}
