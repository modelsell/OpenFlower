import { wishDelete, wishGet, wishPost } from '@/utils/request'

export default class AiLumaVideoApi {
	static list(query: { page: number; pageSize: number }) {
		return wishGet<{
			rows: lumaVideo.lumaInfo[]
			count: number
		}>({
			url: '/luma_video/list',
			data: query,
		})
	}

	static add(data: (lumaVideo.lumaBody | lumaVideo.lumaDraftFinalBody) & { canvasId?: string; canvasNodeId?: string }) {
		return wishPost({
			url: '/queue/addLumaVideoQueue',
			data,
		})
	}
	static del(id: number) {
		return wishDelete({
			url: `/luma_video/del/${id}`,
		})
	}
}
