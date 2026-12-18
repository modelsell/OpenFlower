import { defineStore } from 'pinia'
import type { GlobalState, OrderInfo } from './helper'
import { store } from '@/store'
import { ss } from '@/utils/storage'
export const useGlobalStore = defineStore('global-store', {
	state: (): GlobalState => ({
		payDialog: false,
		goodsDialog: false,
		noticeDialog: false,
		signInDialog: false,
		modelDialog: false,
		activityDialog: false,
		isChatIn: false,
		payModalShow: false,
		fingerprint: 0,
		model: ss.get('model') || 3,
		orderInfo: {} as OrderInfo,
		clipboardText: '',
	}),

	actions: {
		updateClipboardText(text: string) {
			this.clipboardText = text
		},

		updateFingerprint(str: number) {
			let id = str
			/* 超过mysql最大值进行截取 */
			if (id > 2147483647) {
				id = Number(id.toString().slice(-9))
				id = Number(String(Number(id)))
			}
			ss.set('fingerprint', id)
			this.fingerprint = id
		},

		updatePayDialog(payDialog: boolean) {
			this.payDialog = payDialog
		},
		updatePayModalShow(payModalShow: boolean) {
			this.payModalShow = payModalShow
		},
		//
		updateModelDialog(modelDialog: boolean) {
			this.modelDialog = modelDialog
		},

		updateIsChatIn(isChatIn: boolean) {
			this.isChatIn = isChatIn
		},

		updateGoodsDialog(goodsDialog: boolean) {
			this.goodsDialog = goodsDialog
		},

		updateSignInDialog(signInDialog: boolean) {
			this.signInDialog = signInDialog
		},

		updateNoticeDialog(noticeDialog: boolean) {
			this.noticeDialog = noticeDialog
		},

		updateActivityDialog(activityDialog: boolean) {
			this.activityDialog = activityDialog
		},

		updateOrderInfo(orderInfo: OrderInfo | {}) {
			this.orderInfo = orderInfo
		},

		updateModel(model: number) {
			ss.set('model', model)
			this.model = model
		},
	},
})

export function useGlobalStoreWithOut() {
	return useGlobalStore(store)
}
