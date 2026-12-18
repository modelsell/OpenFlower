import api from '../index'

export default {
    list: params => api.get('team/admin/list', { params }),
    members: params => api.get('team/admin/members', { params }),
}
