import { get } from '@/utils/request'
export default class showCaseApi {
	static getCateList() {
		return get<{ list: Tp.showCaseCate[] }>({
			url: '/showcaseCate',
		})
	}
	static getShowCaseList(data:{ page:number, size:number,category?:string }) {
		return get<{ total: number; list: Tp.showCase[] }>({
			url: '/showcase',
			data
		})
	}
}
