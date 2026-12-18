import api from '../index'

export default {
  recMjDrawImg: (data: { id: number }) => api.post('suno/rec', data),
  delChatLog: (data: { id: number }) => api.post('suno/del', data),
  getList(params: any) {
    return api.get('/suno/AdminSunoList', {
      params,
    })
  },
}
