declare namespace Tp {
	interface Lexicon {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		enKeyword: string
		cnKeyword: string
		category: string
		image: string
		sort: number
		status: number
		cateId?: number
	}

	interface LexiconCate {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		name: string
		sort: number
		status: number
		icon?: string
	}

	interface NoticeRsp {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		title: string
		tags: string
		content: string
		order: number
	}
	interface ClassInfo {
		id: number
		createdAt: string
		updatedAt: string
		deletedAt: null
		name: string
		sort: number
		status: number
		type: string
	}
}
