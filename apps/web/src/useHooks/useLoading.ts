import type { MessageReactive } from 'naive-ui'
import { useMessage } from 'naive-ui'

export default function useLoading() {
	const message = useMessage()
	let loading: MessageReactive | undefined
	const status = ref(false)
	const startLoading = async (
		msg: string = '加载中...',
		callFn?: () => void | Promise<void>,
		hideLoading?: boolean
	) => {
		closeLoading()
		status.value = true
		!hideLoading &&
			(loading = message.loading(msg, {
				duration: 0,
			}))
		if (callFn) {
			try {
				await callFn()
			} catch (error: any) {
				closeLoading('error', error || error.message || '加载失败!')
			}
		}
	}
	const closeLoading = (
		type?: 'success' | 'error' | undefined,
		Msg?: string
	) => {
		if (Msg) {
			type === 'error' && message.error(Msg)
			type === 'success' && message.success(Msg)
		}
		closeMsg()
	}
	const closeMsg = () => {
		loading && loading.destroy()
		loading = undefined
		status.value = false
	}
	return {
		loading,
		status,
		startLoading,
		closeLoading,
		createMessage: message.create,
	}
}
