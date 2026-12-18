import api from '../index'

export default {
  upgradeBalance: () => api.post('balance/upgradeBalance'),
  queryUserAccountLog: (params: Api.ListQuery) => api.get('balance/accountLog', { params }),
  queryAdminUsageLog: (params: Api.ListQuery) => api.get('balance/adminUsageLog', { params }),
  backfillCanvasId: () => api.post('balance/backfillCanvasId'),
}
