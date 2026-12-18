import api from '../index'

export default {
    list: (params: Api.ListQuery) => api.get('canvas/admin/list', { params }),
    delete: (params: { canvasId: string }) => api.post('canvas/delete', params),
    detail: (params: { canvasId: string }) => api.get('canvas/detail', { params }),
}
