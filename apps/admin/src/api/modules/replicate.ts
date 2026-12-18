import api from '../index'

export default {
	getList: (params: any) =>
		api.get('/replicate/adminList', {
			params,
		}),

	Del: (id: number) => api.delete('/replicate/adminDel?id=' + id),
}
