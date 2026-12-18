import { get } from '@/utils/request'

export default class SystemApi {
	static async getNotice() {
		return get<WishRsp.BaseList<Tp.NoticeRsp>>({
			url: '/noticeBoard',
		})
	}
}
