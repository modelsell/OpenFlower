import api from '..'

export default class LexiconApi {
	static getCateList() {
		return api.get<Tp.LexiconCate[]>('/categories/admin')
	}

	// 新增分类
	static addCate(data: Partial<Tp.LexiconCate>) {
		return api.post('/categories', data)
	}

	static delCate(id: number) {
		return api.delete(`/categories/${id}`)
	}

	// 更新分类
	static updateCate(data: Partial<Tp.LexiconCate>) {
		return api.put(`/categories/${data.id}`, data)
	}

	static getLexiconList(params: Api.ListQuery) {
		return api.get<Api.RowsData<Tp.Lexicon>>('/thesaurus/admin', { params })
	}

	// 新增
	static addLexicon(data: Partial<Tp.Lexicon>) {
		return api.post('/thesaurus', data)
	}

	// 更新
	static updateLexicon(data: Partial<Tp.Lexicon>) {
		return api.put(`/thesaurus/${data.id}`, data)
	}

	// 删除
	static delLexicon(id: number) {
		return api.delete(`/thesaurus/${id}`)
	}
}
