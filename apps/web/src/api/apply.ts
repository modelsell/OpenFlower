import { get, post, del } from '@/utils/request'
//生成
export function fetchSyncSDQueueAPI<T>(data: {}) {
	return post({
		url: '/queue/addSdQueue',
		data,
	})
}
//历史记录列表
export function applyHistoryListAPI<T>(data: {
	page: number
	pageSize: number
}) {
	return get({
		url: '/sd_task/list',
		data,
	})
}
//删除历史记录
export function delapplyHistoryAPI<T>(data: { id: string | number }) {
	return del({
		url: '/sd_task/del',
		data,
	})
}
//图片发布
export function getImgRce<T>(data: { id: number }) {
	return post({
		url: '/midjourney/RecUser',
		data,
	})
}
