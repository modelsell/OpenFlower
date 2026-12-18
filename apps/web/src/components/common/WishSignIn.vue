<script setup lang="ts">
import {} from 'vue'
const $emits = defineEmits<{
	(e: 'close'): void
}>()
import { NButton, NCalendar, NCard, NSpace, NSpin, useMessage } from 'naive-ui'
import { computed, ref } from 'vue'
import { isThisMonth } from 'date-fns'
import { SvgIcon } from '@/components/common'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { useAuthStore } from '@/store'
import { fetchSignInAPI, fetchSignLogAPI } from '@/api/signin'
import type { ResData } from '@/api/types'
import { useToRefsAppStore } from '@/store/wishAppStore'

withDefaults(
	defineProps<{
		closable?: boolean
	}>(),
	{
		closable: true,
	}
)

const { todayIsSign } = useToRefsAppStore()
const todyParams = {
	year: new Date().getFullYear(),
	day: new Date().getDate(),
	month: new Date().getMonth() + 1,
}

const authStore = useAuthStore()
const loading = ref(false)
const { isMobile } = useBasicLayout()
const signInData = ref([])
const ms = useMessage()
const value = undefined
const signInLoading = ref(false)

function isDateDisabled(timestamp: number) {
	if (!isThisMonth(timestamp)) return true
	return false
}

/* 连续签到天数 */
const consecutiveDays = computed(() => authStore.userInfo.consecutiveDays)
const signInModel3Count = computed(
	() => Number(authStore.globalConfig?.signInModel3Count) || 0
)
const signInModel4Count = computed(
	() => Number(authStore.globalConfig?.signInModel4Count) || 0
)
const signInMjDrawToken = computed(
	() => Number(authStore.globalConfig?.signInMjDrawToken) || 0
)

function signed(month: number, date: number) {
	if (!signInData.value.length) return false
	const str = `${new Date().getFullYear()}-${month
		.toString()
		.padStart(2, '0')}-${date.toString().padStart(2, '0')}`
	const res: any = signInData.value.find((item: any) => item.signInDate === str)
	return !res ? false : res?.isSigned
}

async function getSigninLog() {
	try {
		loading.value = true
		const res: ResData = await fetchSignLogAPI()
		signInData.value = res.data
		// console.log('signInData', signInData.value)
		// 判断今天是否已签到
		const today = signInData.value.find((item: any) => {
			const arr = item.signInDate.split('-')
			return (
				Number(arr[1]) == todyParams.month &&
				Number(arr[2]) == Number(todyParams.day)
			)
		})
		if (today) {
			todayIsSign.value = (today as any).isSigned
		}
		loading.value = false
	} catch (error) {
		loading.value = false
	}
}

async function handleSignIn(month: number, date: number) {
	if (month == todyParams.month && date == todyParams.day) {
		try {
			signInLoading.value = true
			const res: ResData = await fetchSignInAPI()
			if (res.success) ms.success('签到成功！')
			getSigninLog()
			authStore.getUserInfo()
			signInLoading.value = false
		} catch (error) {
			signInLoading.value = false
		}
	} else {
		ms.error('今日不可签到')
	}
}

onMounted(() => {
	getSigninLog()
})
</script>
<template>
	<NSpace vertical>
		<NCard
			:bordered="closable"
			:closable="closable"
			@close="
				() => {
					$emits('close')
				}
			">
			<template #header>
				<span class="text-base font-bold flex items-center"
					>签到奖励
					<n-divider vertical />
					<span class="tracking-[1px]">
						<span class="text-[#717274]">已连续签到</span>
						<b class="text-[--primaryColor] px-2">{{ consecutiveDays }}</b
						>天</span
					></span
				>
			</template>
			<div
				class="flex bg-[#F7F7FA] dark:bg-[#1C1E24] primaryRadius py-1 px-4 text-[13px] font-bold tracking-[0.5px] flex-wrap">
				每日签到赠送：
				<span v-if="signInModel3Count > 0"
					><b class="text-[--primaryColor] px-1">{{ signInModel3Count }}</b
					>积分基础模型对话额度</span
				>
				<span v-if="signInModel4Count > 0"
					><b class="ml-2 text-[--primaryColor] px-1">{{ signInModel4Count }}</b
					>积分高级模型对话额度</span
				>
				<span v-if="signInMjDrawToken > 0"
					><b class="ml-2 text-[--primaryColor] px-1">{{ signInMjDrawToken }}</b
					>点绘画积分额度</span
				>
			</div>
			<NSpin
				:show="loading"
				class="mt-5">
				<NCalendar
					v-model:value="value"
					style="height: 420px"
					:is-date-disabled="isDateDisabled">
					<template v-slot:default="{ month, date }">
						<!-- header 插槽的内容放这里 -->
						<div
							v-if="signed(month, date)"
							class="flex items-center w-full mt-2">
							<n-button
								strong
								size="small"
								color="#F6FFED">
								<SvgIcon
									class="text-[13px] text-[#04BE00]"
									icon="heroicons:gift" />
								<span
									v-if="!isMobile"
									class="ml-2 text-xs text-[#04BE00]"
									>已签到</span
								>
							</n-button>
						</div>
						<div
							v-if="
								!signed(month, date) &&
								date < todyParams.day &&
								month == todyParams.month
							"
							class="flex items-center w-full mt-2 justify-center">
							<n-button
								secondary
								strong
								size="small">
								<SvgIcon
									class="text-[13px]"
									icon="carbon:close-outline" />
								<span
									v-if="!isMobile"
									class="ml-2 text-xs"
									>未签到</span
								>
							</n-button>
						</div>
						<div
							@click="handleSignIn(month, date)"
							v-if="
								!signed(month, date) &&
								date >= todyParams.day &&
								month == todyParams.month
							"
							class="flex items-center w-full mt-2 justify-center">
							<n-button
								secondary
								strong
								size="small"
								type="primary">
								<SvgIcon
									class="text-[13px]"
									icon="mdi:gift" />
								<span
									v-if="!isMobile"
									class="ml-2 text-xs"
									>等待签到</span
								>
							</n-button>
						</div>
					</template>
				</NCalendar>
				<div class="h-[10px]"></div>
			</NSpin>
		</NCard>
	</NSpace>
</template>
<style scoped lang="less">
//
</style>
