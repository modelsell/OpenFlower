import api from '../index'

interface DrawPrompt {
  id?: number
  prompt: string
  title: string
  status: boolean
  isCarryParams: boolean
  order: number
  aspect: string
}

export default {
  queryAdminDrawList: (params: Api.ListQuery) => api.get('midjourney/adminDrawList', { params }),
  salesAuditOrder: (data: { id: number; status: number }) => api.post('sales/auditOrder', data),
  updateSalesUser: (data: Api.SalesUserSettings) => api.post('sales/updateUserSales', data),
  queryRecords: (params: Api.ListQuery) => api.get('sales/inviteRecords', { params }),
  querySalesUserList: (params: Api.ListQuery) => api.get('sales/salesUserList', { params }),
  queryPrompts: () => api.get('midjourney/queryPrompts'),
  setPrompt: (data: DrawPrompt) => api.post('midjourney/setPrompt', data),
  delPrompt: (data: { id: number }) => api.post('midjourney/delPrompt', data),
}
