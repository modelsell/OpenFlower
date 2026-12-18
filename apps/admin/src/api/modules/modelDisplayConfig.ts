import request from '@/api'

export default {
  list: (params: { scene?: 'chat' | 'image' | 'video' }) => request.get('/modelDisplayConfig/admin/list', { params }),
  create: (data: any) => request.post('/modelDisplayConfig/create', data),
  update: (data: any) => request.post('/modelDisplayConfig/update', data),
  delete: (id: number) => request.delete('/modelDisplayConfig/delete', { params: { id } }),
}
