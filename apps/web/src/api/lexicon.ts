import { get } from '@/utils/request'
export default class LexiconApi {
	static getCateList() {
		return get<Tp.LexiconCate[]>({
			url: '/categories',
		})
	}
	static getLexiconList(data:{ page:number, size:number,category?:number }) {
		return get<{ total: number; list: Tp.Lexicon[] }>({
			url: '/thesaurus',
			data
		})
	}
}
