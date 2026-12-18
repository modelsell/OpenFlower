import { get } from '@/utils/request'
export default class drawApi {
	static cateList() {
		return get<Tp.LexiconCate[]>({
			url: '/galleryCategories',
		})
	}
}
