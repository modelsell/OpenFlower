<script setup lang="ts">
import {} from 'vue'
// import avatarImg from "@/assets/avatar.png";
// import { useAuthStore } from "@/store";
import { drawReImg, fetchDownloadImg, getSeedFromText,translateChina } from '@/api'
import type { ResData } from '@/api/types'
import { useMessage, useDialog, NInput, NInputNumber } from 'naive-ui'
import WishAvatar from '@/layout/components/WishAvatar.vue'
import { copyText } from '@/utils/format'
import CanvasMask from '@/components/common/CanvasMask/index.vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { useAuthStore } from '@/store'
// import { removeImgUrl } from '@/utils/wishCommon'
import { removeImgUrl, removeSrefCref } from '@/utils/wishCommon'
import errorSvg from '@/components/common/errorSvg.vue'
const width = document.documentElement.clientWidth - 50 //获取屏幕宽度
const authStore = useAuthStore()
const globalConfig = computed(() => authStore.globalConfig)
const dialog = useDialog()
const { isMobile } = useBasicLayout()
const ms = useMessage()
const props = defineProps<{
	avatar?: string
	prompt?: string
	engPrompt?: string
	img?: string
	info: Tp.DrawImgInfo
}>()

const emit = defineEmits(['queryData'])
/* 删除图片 */
async function handleDeleteDraw(item: any) {
	const { id } = props.info
	const res: ResData = await fetchDownloadImg({ id })
	if (!res.success) return ms.error(res.message)
	ms.success('删除绘制记录成功！')
	emit('queryData')
}
// const authStore = useAuthStore();
const statusType = computed(() => {
	const { status } = props.info
	if (status === 2 || status == 1) return 'info'
	if (status === 3) return 'primary'
	if (status === 4) return 'error'
	if (status === 5) return 'error'
	return 'info'
})
const getImg = (info: Tp.DrawImgInfo) => {
	let { fileInfo } = info
	if (fileInfo && typeof fileInfo === 'string') {
		try {
			fileInfo = JSON.parse(fileInfo)
		} catch (error) {}
	}
	if (fileInfo && typeof fileInfo === 'object') {
		const { cosUrl } = fileInfo
		return cosUrl ? cosUrl : imgSeedInfo.value?.imageUrl
	}
	return ''
}
const isGetImgUrl = (info: Tp.DrawImgInfo) => {
	const url = getImg(info)
	return url.length > 0
}
const imgSeedInfo = ref<Tp.GetSeed | null>(null)
const promptEnArr = ref<string[]>([])
type cateBtnName = '变幻' | '扩展' | '平移' | '放大' | '微调' | '未知' | '重绘'
interface cateBtn {
	title: cateBtnName
	key: string | string[]
	btns: Tp.Button[]
}

const keysToChinese: any = {
	U1: '左上',
	U2: '右上',
	U3: '左下',
	U4: '右下',
	V1: '左上',
	V2: '右上',
	V3: '左下',
	V4: '右下',
	'🔄': '重绘',
	'Upscale (2x)': '2倍',
	'Upscale (4x)': '4倍',
	'Upscale (Subtle)': '2倍',
	'Upscale (Creative)': '4倍',
	'Vary (Subtle)': '微弱',
	'Vary (Strong)': '强烈',
	'Vary (Region)': '局部重绘',
	'Zoom Out 2x': '扩展2.0',
	'Zoom Out 1.5x': '扩展1.5',
	'Custom Zoom': '自定义扩展',
	'⬅️': '向左',
	'➡️': '向右',
	'⬆️': '向上',
	'⬇️': '向下',
	'Make Square': '正方形',
}
const cateBtns = ref<{
	[key in cateBtnName]: cateBtn
}>({
	变幻: {
		title: '变幻',
		key: ['Upscale', 'Vary'],
		btns: [],
	},
	扩展: {
		title: '扩展',
		key: [
			'Zoom Out 1.5x',
			'Zoom Out 2x',
			// "Custom Zoom"
		],
		btns: [],
	},
	平移: {
		title: '平移',
		key: ['⬅️', '➡️', '⬆️', '⬇️', 'Make Square'],
		btns: [],
	},
	放大: {
		title: '放大',
		key: ['U1', 'U2', 'U3', 'U4'],
		btns: [],
	},
	微调: {
		title: '微调',
		key: ['V1', 'V2', 'V3', 'V4'],
		btns: [],
	},
	未知: {
		title: '未知',
		key: [
			// "❤️"
		],
		btns: [],
	},
	重绘: {
		title: '重绘',
		key: ['🔄'],
		btns: [],
	},
})
const getSeed = async () => {
	if (typeof props.info.messageInfo == 'object') {
		imgSeedInfo.value = props.info.messageInfo
	} else {
		try {
			imgSeedInfo.value = JSON.parse(props.info.messageInfo)
		} catch (error) {
			console.error('getSeed error', error)
		}
	}
	try {
		if (imgSeedInfo.value) {
			const { promptEn } = imgSeedInfo.value
			const isCludes = imgSeedInfo.value?.promptEn.includes('\n\n')
			const arr = promptEn.split('\n\n')
			if (isCludes && arr.length > 3) {
				promptEnArr.value = arr
			}
		}
	} catch (error) {}
	const cateBtnsCopy: cateBtn[] = []
	// 按钮置空
	Object.values(cateBtns.value).map((item) => {
		item.btns = []
		cateBtnsCopy.push(item)
	})
	const unknownArr: Tp.Button[] = []
	// 按钮进行分类
	if (imgSeedInfo.value && imgSeedInfo.value.buttons) {
		const buttons = imgSeedInfo.value.buttons
		// console.log(
		// 	'imgSeedInfo.value.buttons',
		// 	imgSeedInfo.value.buttons,
		// 	cateBtnsCopy
		// )
		cateBtnsCopy.map((item) => {
			const { key } = item
			if (Array.isArray(key)) {
				key.map((k) => {
					buttons.map((btn) => {
						// console.log('btn.label', btn.label.toLocaleLowerCase())
						// console.log('key', k.toLocaleLowerCase())
						if (btn.label.includes(k) || btn.emoji.includes(k)) {
							item.btns.push(btn)
						} else {
							// push进未知
							unknownArr.push(btn)
						}
					})
				})
			} else {
				buttons.map((btn) => {
					if (btn.label.includes(key) || btn.emoji.includes(key)) {
						item.btns.push(btn)
					} else {
						// push进未知
						unknownArr.push(btn)
					}
				})
			}
		})
	}
	const objCateBtnsCopy = { ...cateBtns.value }
	cateBtnsCopy.map((item: cateBtn) => {
		objCateBtnsCopy[item.title].btns = item.btns
	})
	cateBtns.value = objCateBtnsCopy
	console.log('cateBtns', cateBtns.value)

	// console.log('first imgSeedInfo', imgSeedInfo.value)
}
watch(
	() => props.info,
	() => {
		getSeed()
	},
	{
		deep: true,
		immediate: true,
	}
)
const pageState = reactive({
	isShow: false,
	uri_base64: '',
})
// 局部重绘的customId
const customId = ref('')
const customState = reactive({
	// 自定义扩展val
	customZoomVal: 0,
})
const resetDraw = async (info: Tp.Button | null) => {
	if (!props.info || !imgSeedInfo.value || !info)
		return console.log('没有获取到操作信息!')
	const actionName = getKeysToChinese(info)
	console.log('actionName',props.info, actionName)
	if (actionName == '局部重绘') {
		pageState.isShow = true
		customId.value = info.customId
		return console.log('局部重绘')
	}
	if (actionName == '自定义重绘') {
		return
	}
	if (actionName == '自定义扩展') {
		dialog.info({
			title: '自定义扩展',
			content: () =>
				h(NInputNumber, {
					placeholder: '请输入扩展倍数,1.0到2.0之间',
					max: 2,
					min: 1,
					precision: 2,
					onChange: (val) => {
						val && (customState.customZoomVal = val)
					},
				}),
			positiveText: '确认',
			negativeText: '取消',
			onPositiveClick: () => {
				console.log('确认')
			},
		})
		return
	}
	if (actionName.includes('自定义')) {
		return ms.info('暂未开放!')
	}
	const data = {
		operation: 'action',
		taskId: props.info.message_id,
		// type,
		action: info.customId,
		model:props.info.model,
	}
	console.log('data', data)
	await drawReImg(data)
	emit('queryData')
	ms.success('操作成功!')
}
const updateFileInfo = () => {
	console.log('updateFileInfo')
}
const speedCode = ref(0)
const isGetSeedNow = ref(false)
const sendGetSeed = async () => {
	copyText(props.info.seed_id || '')
	if (speedCode.value || props.info.seed_id) {
		copyText(speedCode.value || props.info.seed_id)
		return ms.success('已复制种子码到剪切板!')
	}
	if (isGetSeedNow.value) return ms.info('正在获取种子中...')
	isGetSeedNow.value = true
	const loading = ms.loading('获取种子中...', {
		duration: 0,
	})
	try {
		const resp = await getSeedFromText(props.info.message_id)
		speedCode.value = resp.data.result
		ms.success('获取种子成功!')
		copyText({
			text: speedCode.value + '',
		})
		ms.success('已复制种子码到剪切板!')
		emit('queryData')
	} catch (error) {
		ms.error('获取种子失败!')
	}
	loading.destroy()
}
const getKeysToChinese = (info: Tp.Button) => {
	const { label, emoji } = info
	const str = keysToChinese[label || emoji]
	return str || label || emoji
}
const canvasRef = ref()
const resetDrawVal = ref('')
const canvasActions = async (type: String) => {
	switch (type) {
		case 'clear':
			canvasRef.value.clear()
			break
		case 'undo':
			canvasRef.value.undo()
			break
		case 'ok':
			const data = {
				action: customId.value,
				operation: 'action',
				taskId: props.info.message_id,
				maskBase64: await canvasRef.value.getBase(),
				prompt: await translateChina(resetDrawVal.value),
			}
			pageState.isShow = false
			await drawReImg(data)
			emit('queryData')
			ms.success('操作成功!')
			break
	}
}
onMounted(() => {
	getSeed()
})
</script>
<template>
	<div class="w-full mt-2">
		<div
			class="w-full relative bg-[white] dark:bg-[#1C1E24] primaryRadius"
			:class="`${isMobile ? 'p-[10px]' : 'p-[20px]'}`">
			<div class="w-full">
				<div class="w-title flex gap-4 w-full">
					<div>
						<!-- <img
							class="w-[40px] h-[40px] primaryRadius"
							:src="globalConfig.clientLogoPath" /> -->
						<!-- <img
							class="w-[40px] h-[40px] primaryRadius"
							src="../../../assets/avatar_old.png" /> -->
						<WishAvatar />
					</div>
					<div class="w-full flex flex-col gap-1">
						<div
							class="flex w-full"
							:class="`${
								isMobile ? ' items-baseline justify-between' : 'justify-between'
							}`">
							<div
								class="flex gap-2 flex-wrap"
								:class="`${
									isMobile ? 'flex-col items-start' : 'flex-row items-end'
								}`">
								<div class="text-[black] dark:text-[white]">
									{{ info.createdAt }}
								</div>
								<div class="text-[#7B7D80] text-[12px] dark:text-[white]">
									midjourney
								</div>
								<div
									class="flex gap-2 whitespace-nowrap"
									v-if="
										info.message_id && isGetImgUrl(info) && !promptEnArr.length
									"
									@click="sendGetSeed">
									<div class="text-[black] dark:text-[white] text-[12px]">
										Seed
									</div>
									<div
										class="text-[--primaryColor] dark:text-[white] text-[12px] cursor-pointer">
										{{ speedCode || info.seed_id || '获取种子' }}
									</div>
								</div>
							</div>
							<div class="flex gap-4 whitespace-nowrap">
								<div
									v-if="imgSeedInfo && imgSeedInfo.promptEn"
									@click="
										() => {
											copyText({
												text: imgSeedInfo?.promptEn || '',
											})
											ms.success('复制成功!')
										}
									"
									class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]">
									<SvgIcon
										icon="lucide:copy"
										class="text-[18px]" />
									<span v-if="!isMobile">复制提示词</span>
								</div>
								<n-popconfirm @positive-click="handleDeleteDraw">
									<template #trigger>
										<div
											class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]">
											<SvgIcon
												icon="ic:outline-delete"
												class="text-[18px]" />
											<span v-if="!isMobile">删除</span>
										</div>
									</template>
									<span class="text-[black] dark:text-[white]"
										>确认删除吗?</span
									>
								</n-popconfirm>
							</div>
						</div>

						<span
							class="text-[black] font-bold dark:text-[white]"
							v-if="
								info.progress && info.progress != '100' && statusType != 'error'
							"
							>AI生成图片进度: {{ info.progress }}%</span
						>
						<img
							v-if="
								(info.status == 2 || info.status == 1) && !isGetImgUrl(info)
							"
							class="primaryRadius w-[300px] m-2 ml-0"
							:class="`${isMobile ? 'w-[240px]' : 'w-[300px]'}`"
							src="../../../assets/loading.gif"
							alt=""
							draggable="false" />
						<div class="text-[black] font-bold dark:text-[white]">
							{{ imgSeedInfo && (info.chinese_prompt || imgSeedInfo.prompt) }}
						</div>
						<div class="hr w-full border border-dashed"></div>
						<div class="engPrompt text-[#7B7D80] dark:text-[white] w-full">
							<blockquote
								class="w-full overflow-hidden"
								v-if="
									promptEnArr.length == 0 && imgSeedInfo && imgSeedInfo.promptEn
								">
								{{ removeSrefCref(removeImgUrl(imgSeedInfo.promptEn)) }}
							</blockquote>

							<span
								v-else
								class="flex flex-col">
								<span
									v-for="(str, i) in promptEnArr"
									:key="i">
									{{ str }}
								</span>
							</span>
						</div>
						<div class="imgBox flex py-3 text-[black]">
							<n-image
								v-if="isGetImgUrl(info)"
								:width="isMobile ? 240 : 280"
								:src="getImg(info)" />
							<errorSvg />
						</div>
						<!-- 按钮组 -->
						<div
							class="btnBox flex flex-col flex-wrap font-bold"
							v-if="statusType == `primary`">
							<div
								class="axuBtns flex flex-col gap-3 flex-wrap"
								v-if="
									imgSeedInfo &&
									imgSeedInfo.buttons &&
									imgSeedInfo.buttons.length >= 9
								">
								<!-- 按钮组 -->
								<div
									class="flex gap-[10px] items-center flex-wrap"
									v-if="cateBtns.放大.btns.length">
									<div class="text-[black] dark:text-[white]">
										{{ cateBtns['放大'].title }}
									</div>
									<n-button
										:size="isMobile ? 'small' : 'medium'"
										v-for="(tar, i) in cateBtns.放大.btns"
										:key="i"
										@click="resetDraw(tar)">
										{{ getKeysToChinese(tar) }}
									</n-button>
								</div>
								<!-- 按钮组 -->
								<div
									class="flex gap-[10px] items-center flex-wrap"
									v-if="cateBtns.微调.btns.length">
									<div class="text-[black] dark:text-[white]">
										{{ cateBtns['微调'].title }}
									</div>
									<n-button
										:size="isMobile ? 'small' : 'medium'"
										v-for="(tar, i) in cateBtns.微调.btns"
										:key="i"
										@click="resetDraw(tar)">
										{{ getKeysToChinese(tar) }}
									</n-button>
								</div>
							</div>
							<div
								class="pt-4"
								v-if="imgSeedInfo && cateBtns.重绘.btns.length">
								<n-button
									:size="isMobile ? 'small' : 'small'"
									:class="`${isMobile ? '!w-[240px]' : '!w-[300px]'}`"
									v-for="(tar, i) in cateBtns.重绘.btns"
									:key="i"
									@click="resetDraw(tar)">
									{{ getKeysToChinese(tar) }}
								</n-button>
							</div>
							<!--  -->
							<div
								class="axuBtns flex flex-col gap-[10px] flex-wrap"
								v-if="
									imgSeedInfo &&
									imgSeedInfo.buttons &&
									imgSeedInfo.buttons.length >= 10
								">
								<!-- 按钮组 -->
								<div
									class="flex gap-[10px] items-center flex-wrap"
									v-if="cateBtns.变幻.btns.length">
									<div class="text-[black] dark:text-[white]">
										{{ cateBtns['变幻'].title }}
									</div>
									<n-button
										:size="isMobile ? 'small' : 'medium'"
										v-for="(tar, i) in cateBtns.变幻.btns"
										:key="i"
										@click="resetDraw(tar)">
										{{ getKeysToChinese(tar) }}
									</n-button>
								</div>
								<!-- 按钮组 -->
								<div
									class="flex gap-[10px] items-center flex-wrap"
									v-if="cateBtns.扩展.btns">
									<div class="text-[black] dark:text-[white]">
										{{ cateBtns['扩展'].title }}
									</div>
									<n-button
										:size="isMobile ? 'small' : 'small'"
										v-for="(tar, i) in cateBtns.扩展.btns"
										:key="i"
										@click="resetDraw(tar)">
										{{ getKeysToChinese(tar) }}
									</n-button>
								</div>
								<!-- 按钮组 -->
								<div
									class="flex gap-[10px] items-center flex-wrap"
									v-if="cateBtns.平移.btns">
									<div class="text-[black] dark:text-[white]">
										{{ cateBtns['平移'].title }}
									</div>
									<n-button
										:size="isMobile ? 'small' : 'small'"
										v-for="(tar, i) in cateBtns.平移.btns"
										:key="i"
										@click="resetDraw(tar)">
										{{ getKeysToChinese(tar) }}
									</n-button>
								</div>
								<div
									class="flex gap-[10px] items-center flex-wrap"
									v-if="cateBtns.未知.btns.length">
									<div class="text-[black] dark:text-[white]">
										{{ cateBtns['未知'].title }}
									</div>
									<n-button
										:size="isMobile ? 'small' : 'small'"
										v-for="(tar, i) in cateBtns.未知.btns"
										:key="i"
										@click="resetDraw(tar)">
										{{ getKeysToChinese(tar) }}
									</n-button>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
		<div class="h-[10px]"></div>

		<NModal
			v-model:show="pageState.isShow"
			preset="card"
			:title="$t('mjchat.redrawEditing')"
			@close="pageState.isShow = false"
			class="!max-w-[545px] h-[670px]">
			<div class="flex flex-col gap-3">
				<div
					class="min-w-[300px]"
					:class="{
						' min-h-[500px]': !isMobile,
						' min-h-[450px]': isMobile,
					}"
					v-if="isGetImgUrl(info) && pageState.isShow">
					<CanvasMask
						class="m-auto"
						ref="canvasRef"
						:updateFileInfo="updateFileInfo"
						:max="isMobile ? width : 500"
						:src="getImg(info)" />
				</div>
				<div class="">
					<n-input
						v-model:value="resetDrawVal"
						placeholder="选填 在此输入选中区域要改变的描述" />
				</div>
				<div class="flex justify-between">
					<div class="flex flex-wrap gap-2">
						<n-button @click="canvasActions(`clear`)">清除</n-button>
						<n-button @click="canvasActions(`undo`)">撤回</n-button>
					</div>
					<n-button
						@click="canvasActions(`ok`)"
						type="primary"
						>确认</n-button
					>
				</div>
			</div>
			<!-- @success="maskOk" -->
		</NModal>
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
