
import { get, post ,wishDelete } from '@/utils/request'

//获取任务列表
export function getReplicateApi<T>(data: {
	page?: number
	pageSize?: number
}): Promise<T> {
	return get<T>({ url: '/replicate/list', data }) as Promise<T>
}

//列表删除
export function DelReplicateApi<T>( id: number ): Promise<T> {
	return wishDelete<T>({ url: '/replicate/del?id='+id }) as Promise<T>
}

// 提交试衣任务
export function getClothApi<T>(data: { face_image: string,commerce_image:string }): Promise<T> {
  return post<T>({ url: '/queue/addEcommerce', data }) as Promise<T>
}
// 提交扩展任务
export function getPainterApi<T>(data: { prompt: string, image:string }): Promise<T> {
  return post<T>({ url: '/queue/addRealisticoutpainter', data }) as Promise<T>
}
//获取背景替换接口
export function getBgChangeApi<T>(data: { prompt: string, image:string }): Promise<T> {
  return post<T>({ url: '/queue/addRealistic', data }) as Promise<T>
}
