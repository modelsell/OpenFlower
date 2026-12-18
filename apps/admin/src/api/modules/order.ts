import api from '../index'

export default {
	queryAllOrder: (params: Api.ListQuery) => api.get('order/queryAll', { params }),
	deleteOrder: (data: { orderId: string }) => api.post('order/delete', data),
	deleteNotPay: () => api.post('order/deleteNotPay'),
}
