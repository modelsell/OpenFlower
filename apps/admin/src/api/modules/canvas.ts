import api from '../index'

export default {
    list: params => api.get('canvas/admin/list', { params }),
    delete: params => api.post('canvas/delete', params),
    detail: params => api.get('canvas/detail', { params }),
}
