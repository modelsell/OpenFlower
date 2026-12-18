import api from '../index'

export default {
    list: (params: Api.ListQuery) => api.get('team/admin/list', { params }),
    members: (params: { teamId: number }) => api.get('team/admin/members', { params }),
}
