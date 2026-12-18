<script setup lang="ts">
import {
	NButton,
	NCard,
	NGrid,
	NGridItem,
	NIcon,
	NModal,
	NSkeleton,
	NSpace,
	useDialog,
	useMessage,
} from 'naive-ui'
import { CloseOutline } from '@vicons/ionicons5'
import { computed, ref } from 'vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { useWechatPackagePayment } from '@/views/pay/wechatPayment'
import PayModal from './PayModal.vue'

import preferentialIcon from '@/assets/images/preferential.png'
import { useAuthStore, useGlobalStoreWithOut } from '@/store'
defineProps<Props>()
const authStore = useAuthStore()
const useGlobalStore = useGlobalStoreWithOut()
const loading = ref(true)
const { isSmallMd } = useBasicLayout()
const packageList = ref<Pkg[]>([])
const message = useMessage()
const dialog = useDialog()

const payPlatform = computed(() => {
	const { payHupiStatus, payEpayStatus, payMpayStatus, payWechatStatus } =
		authStore.globalConfig
	if (Number(payWechatStatus) === 1) return 'wechat'

	if (Number(payMpayStatus) === 1) return 'mpay'

	if (Number(payHupiStatus) === 1) return 'hupi'

	if (Number(payEpayStatus) === 1) return 'epay'
	return null
})

const payChannel = computed(() => {
	const { payEpayChannel, payMpayChannel } = authStore.globalConfig
	if (payPlatform.value === 'mpay')
		return payMpayChannel ? JSON.parse(payMpayChannel) : []

	if (payPlatform.value === 'epay')
		return payEpayChannel ? JSON.parse(payEpayChannel) : []

	if (payPlatform.value === 'wechat') return ['wxpay']

	if (payPlatform.value === 'hupi') return ['wxpay']

	return []
})

interface Props {
	visible: boolean
}

interface Pkg {
	id: number
	name: string
	coverImg: string
	des: string
	price: number
	model3Count: number
	model4Count: number
	drawMjCount: number
	extraReward: number
	extraPaintCount: number
	createdAt: Date
}
function openDialog() {
	openDrawerAfter()
}

function handleCloseDialog() {
	packageList.value = []
	loading.value = true
}

const tryWechatPayment = useWechatPackagePayment()
async function handleBuyGoods(pkg: Pkg) {
	if (await tryWechatPayment(pkg.id, payPlatform.value)) return

	/* 其他场景打开支付窗口 */
	useGlobalStore.updateOrderInfo({ pkgInfo: pkg })
	useGlobalStore.updateGoodsDialog(false)
	useGlobalStore.updatePayDialog(true)
}

async function openDrawerAfter() {
	loading.value = true
	try {
		// const res: ResData = await fetchGetPackageAPI({ status: 1, size: 30 })
		// packageList.value = res.data.rows
		loading.value = false
	} catch (error) {
		loading.value = false
	}
}

function handleSuccess(pkg: Pkg) {
	const { name } = pkg
	dialog.success({
		title: '订单确认',
		content: `欢迎选购、确定购买${name}么！`,
		negativeText: '我再想想',
		positiveText: '确认购买',
		onPositiveClick: () => {
			if (!payChannel.value.length) message.warning('管理员还未开启支付！')

			handleBuyGoods(pkg)
		},
	})
}
</script>

<template>
	<PayModal :show="visible" />
</template>
