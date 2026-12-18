import api from '../index'

export default {
	queryCats: (params: Api.ListQuery) => api.get('app/queryAppCats', { params }),
	deleteCats: (data: { id: number }) => api.post('app/delAppCats', data),
	createCats: (data: { name: string; order: number; status: number }) => api.post('app/createAppCats', data),
	updateCats: (data: { name: string; order: number; status: number; id: number }) => api.post('app/updateAppCats', data),
	queryApp: (params: Api.ListQuery) => api.get<{ rows: Api.CatalogItem[]; count: number }>('app/queryApp', { params }),
	deleteApp: (data: { id: number }) => api.post('app/delApp', data),
	createApp: (data: { name: string; order: number; status: number; preset: string }) => api.post('app/createApp', data),
	updateApp: (data: { name: string; order: number; status: number; preset: string; id: number }) => api.post('app/updateApp', data),
	auditPassApp: (data: { id: number }) => api.post('app/auditPass', data),
	auditFailApp: (data: { id: number }) => api.post('app/auditFail', data),
}
