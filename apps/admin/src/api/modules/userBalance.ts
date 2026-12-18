import api from '../index'

export default {
  upgradeBalance: data => api.post('balance/upgradeBalance', data),
  queryUserAccountLog: params => api.get('balance/accountLog', { params }),
  queryAdminUsageLog: params => api.get('balance/adminUsageLog', { params }),
  backfillCanvasId: () => api.post('balance/backfillCanvasId'),
}
