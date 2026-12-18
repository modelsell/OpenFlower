import api from '../index'

export default {
  querySalesOrder: (params: Api.ListQuery) => api.get('sales/salesOrder', { params }),
  salesAuditOrder: (data: { id: number; status: number }) => api.post('sales/auditOrder', data),
  updateSalesUser: (data: Api.SalesUserSettings) => api.post('sales/updateUserSales', data),
  queryRecords: (params: Api.ListQuery) => api.get('sales/inviteRecords', { params }),
  querySalesUserList: (params: Api.ListQuery) => api.get('sales/salesUserList', { params }),
}
