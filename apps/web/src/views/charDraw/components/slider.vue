<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { applyHistoryListAPI, delapplyHistoryAPI } from '@/api/apply'
import switchOptions from '@/components/base/switchOptions.vue'
import WishScrollBar from '@/components/common/WishScrollBar.vue'
import { useMessage, useDialog } from 'naive-ui'
import { translateChina } from '@/api'
const message = useMessage()
const dialog = useDialog()

let props = defineProps([
	'getModel',
	'getparam',
	'HistoryData',
	'HistoryCount',
	'getHistoryList',
])
const $emits = defineEmits(['checkImg', 'createImg', 'openHist'])
console.log('params', props.getparam)

console.log(props.getModel)

const record = ref([
	{ id: 1, tit: '工作区' },
	{ id: 2, tit: '历史记录' },
])
const HistoryData = ref([])

let isSwitch = ref(1)
//切换选项事件
const changeSwitch = (value: number) => {
	isSwitch.value = value
	//console.log(isSwitch.value)
	if (isSwitch.value == 1) {
		//clearTimeout(timer)
		isLookAct.value = 0
		// $emits('openHist', false)
	}

	if (isSwitch.value == 2) {
		let oneData = props.HistoryData.slice(0, 1)[0]
		if (
			oneData &&
			(oneData.status == 'waiting' || oneData.status == 'running')
		) {
			$emits('openHist', false)
		} else {
			$emits('openHist', true)
		}
		//HistoryData.value = props.HistoryData

		props.getHistoryList()
	}
}
// const HistoryCount = ref(0)
// //获取列表
const page = ref(1)
const pageSize = ref(10)
// let isLoopIn = false
// let timer: any = null
// const getHistoryList = async () => {
// 	isLoopIn = true
// 	const { data } = await applyHistoryListAPI({
// 		page: page.value,
// 		pageSize: pageSize.value,
// 	})
// 	const { rows, count } = data
// 	HistoryData.value = rows
// 	HistoryCount.value = count
// 	const curList = HistoryData.value.filter((item: any) =>
// 		['submitted', 'waiting', 'running'].includes(item.status)
// 	)
// 	console.log(44, curList.length, curList.length > 0)
// 	const fisrtImg = HistoryData.value.slice(0, 1)[0]
// 	if (curList.length > 0) {
// 		timer = setTimeout(() => {
// 			getHistoryList()
// 		}, 3000)
// 	} else {
// 		isLoopIn = false
// 	}
// 	$emits('createImg', fisrtImg)
// }
// onMounted(() => {
// 	getHistoryList()
// })
// onBeforeUnmount(() => {
// 	clearTimeout(timer)
// })
//触底
const touchEnds = async () => {
	if (pageSize.value >= props.HistoryCount) return
	pageSize.value += 10
	$emits('openHist', false)

	await props.getHistoryList()
}
//删除选择的历史记录

const delHistory = async (id: number) => {
	dialog.warning({
		title: '警告',
		content: '你确定删除？',
		positiveText: '确定',
		negativeText: '取消',
		onPositiveClick: () => {
			delapplyHistoryAPI({ id }).then((res) => {
				console.log(res)
				if (!res.success) return message.error(res.message)
				message.success('删除绘制记录成功！')
				getHistoryList()
			})
		},
		onNegativeClick: () => {},
	})
}
const typeList = ref([
	{
		img: '../../../../src/assets/songMood/Rectangle147.png',
		desc: 'Stable Diffusion',
	},
])
const isType = ref(0)
function chooseType(idx: number) {
	isType.value = idx
}

let modVal = ref(null)
let options = ref([
	{
		label: '123',
		value: '123',
	},
	{
		label: '333',
		value: '333',
	},
])

let getDemoOpts = ref([
	{
		label: '采样器1',
		value: '采样器1',
	},
	{
		label: '采样器2',
		value: '采样器2',
	},
])

const vf = [
	{
		s: 'width: 100%; height: 100%;',
		label: '1:1',
		text: '头像',
		style: {
			width: '48px',
			height: '48px',
		},
	},
	{
		s: 'width: 50%; height: 100%;',
		label: '3:2',
		text: '文章配图',
		style: {
			width: '54px',
			height: '48px',
		},
	},
	{
		s: 'width: 100%; height: 75%;',
		label: '3:4',
		text: '社交媒体',
		style: {
			width: '54px',
			height: '48px',
		},
	},
	{
		s: 'width: 75%; height: 100%;',
		label: '4:3',
		text: '公众号配图',
		style: {
			width: '68px',
			height: '48px',
		},
	},
	{
		s: 'width: 50%; height: 100%;',
		label: '9:16',
		text: '海报图',
		style: {
			width: '68px',
			height: '48px',
		},
	},
	{
		s: 'width: 100%; height: 50%;',
		label: '16:9',
		text: '电脑壁纸',
		style: {
			width: '48.6%',
			height: '52px',
		},
	},
	{
		s: 'width: 50%; height: 100%;',
		label: '自定义',
		style: {
			width: '48.6%',
			height: '52px',
		},
	},
]

let formState = reactive<{
	sdAppId: number
	imgCount: number //图片数量
	cfg_scale: number //提示词相关性
	scale: string //图片缩放比例
	steps: number //采样步数0-60
	seed: number //种子
	prompt: string //正向提示词
	imgQuality: string //图片质量
	negative_prompt: string //否定提示词
	init_images: string //图片
	customW: string
	customH: string
	denoisingStrengt: string //重绘幅度0-1
}>({
	// 图片比例
	sdAppId: 0,
	imgCount: 1,
	cfg_scale: 0,
	scale: '1:1',
	steps: 0,
	seed: -1,
	imgQuality: '普通',
	prompt: '',
	negative_prompt: '',
	init_images: '',
	customW: '',
	customH: '',
	denoisingStrengt: '',
})

onMounted(() => {
	console.log(11, props.getparam, formState)

	//formState.value = { ...props.getparam }
	if (props.getparam) {
		formState.cfg_scale = props.getparam.cfg_scale
		if (props.getparam.imgCount) {
			formState.imgCount = props.getparam.imgCount
		}
		if (props.getparam.scale) {
			formState.scale = props.getparam.scale
		}
		formState.steps = props.getparam.steps
		formState.seed = props.getparam.seed
		if (props.getparam.imgQuality) {
			formState.imgQuality = props.getparam.imgQuality
		} else {
			formState.imgQuality = '普通'
		}
		formState.negative_prompt = props.getparam.negative_prompt
		formState.denoisingStrengt = props.getparam.denoisingStrengt
		console.log('我是刚来的', formState)
	}
	// const { data } = translateChina(formState.negative_prompt)
	// console.log('33', data)
	//console.log(formState.value.cfg_scale)
})
defineExpose({ formState, page, pageSize })

const qualityList = ref([{ name: '普通' }, { name: '高清' }, { name: '超清' }])
const diaShow = ref(false)
const diaList = ref([
	{ name: '通用' },
	{ name: '动漫' },
	{ name: '摄影' },
	{ name: '3D动漫' },
	{ name: '插画' },
])
const isStyle = ref(0)
function chooseStyle(idx: number) {
	isStyle.value = idx
}
let imgList = ref([
	{ disabled: false, img: '../../src/assets/avatar.png' },
	{ disabled: false, img: '../../src/assets/avatar.png' },
	{ disabled: false, img: '../../src/assets/alipay.png' },
	{ disabled: false, img: '../../src/assets/alipay.png' },
	{ disabled: false, img: '../../src/assets/alipay.png' },
	{ disabled: false, img: '../../src/assets/alipay.png' },
	{ disabled: false, img: '../../src/assets/alipay.png' },
	{ disabled: false, img: '../../src/assets/alipay.png' },
])
let selectImg = ref([])
//弹窗确定
function comfirm() {
	diaShow.value = false
	selectImg.value = imgList.value.filter((item) => {
		return item.disabled == true
	})
}
//弹窗重置
function reset() {
	imgList.value.forEach((item, idx) => {
		item.disabled = false
	})
}
//删除选中的图片
function delImg(idx: number) {
	selectImg.value.splice(idx, 1)
}
//选择查看
const isLookAct = ref()
function lookImg(imgs: any, imgUrl: any, id: number, item: any) {
	let oneData = props.HistoryData.slice(0, 1)[0]
	if (oneData.status == 'waiting' || oneData.status == 'running') {
		$emits('openHist', false)

		return
	} else {
		$emits('checkImg', imgs, imgUrl, item)
		isLookAct.value = id
		formState = item
	}

	// const status=formState

	console.log('form', formState)
}
//随机种子

function randomSeed() {
	formState.seed = Math.floor(Math.random() * 1000000000)
}
</script>

<template>
	<div class="mySlider px-[24px] h-full pb-[24px] overflow-scroll">
		<div class="flex justify-start items-end mt-[10px] ml-[10px]">
			<switchOptions
				:title="record"
				margin="26px"
				@changeSwitch="changeSwitch" />
		</div>
		<template v-if="isSwitch == 1">
			<template v-if="props.getModel == 'char'">
				<div
					class="flex border border-[#E8ECEF] dark:border-0 dark:bg-[#353944] flex-col primaryRadius overflow-hidden mt-[12px] p-[12px]">
					<div class="text-[14px] font-bold mb-[8px]">绘画渠道</div>
					<n-grid
						x-gap="10"
						:cols="3">
						<n-gi
							v-for="(item, idx) in typeList"
							:key="idx"
							@click="chooseType(idx)">
							<div
								class="w-[98px] h-[54px] relative rounded-[10px]"
								:class="[
									isType === idx ? 'border-[2px] border-[#0084FF]' : '',
								]">
								<img
									:src="item.img"
									class="w-[100%] h-[100%]" />
								<div
									class="absolute top-[50%] left-[50%] translate-x-[-50%] text-nowrap text-[12px] translate-y-[-50%] font-bold text-[#fff] dark:text-[#fff]">
									{{ item.desc }}
								</div>
							</div>
						</n-gi>
					</n-grid>
				</div>
			</template>
			<div
				class="hidden flex border border-[#E8ECEF] dark:border-0 dark:bg-[#353944] flex-col primaryRadius overflow-hidden mt-[12px] p-[12px]">
				<p class="font-bold mb-[8px]">风格模型</p>
				<div>
					<div class="flex items-center justify-between mb-[10px]">
						<p class="w-[120px] text-[12px] text-[#a3a5a4] font-bold">
							模型选择
						</p>
						<n-select
							v-model:value="modVal"
							:options="options" />
					</div>
					<div class="flex items-center justify-between">
						<p class="w-[120px] text-[12px] text-[#a3a5a4] font-bold">
							风格选择
						</p>
						<SvgIcon
							icon="ep:edit"
							class="text-[20px] cursor-pointer"
							@click="diaShow = true"></SvgIcon>
					</div>
					<!-- 没有图片上传 -->
					<div
						v-if="selectImg.length <= 0"
						class="w-[80px] h-[80px] cursor-pointer mt-[10px] border border-dashed rounded-[4px] flex items-center justify-center"
						@click="diaShow = true">
						<SvgIcon icon="ep:plus"></SvgIcon>
					</div>
					<!-- 有图片时 -->
					<div
						v-else
						class="flex overflow-scroll"
						style="padding: 12px">
						<div
							class="relative mr-[10px]"
							v-for="(item, idx) in selectImg"
							:key="idx">
							<img
								class="w-[92px] max-w-[82px]"
								:src="item.img" />
							<SvgIcon
								class="absolute cursor-pointer right-[-5px] top-[-10px] text-[18px] text-[#0084FF]"
								icon="ep:circle-close-filled"
								@click="delImg(idx)">
							</SvgIcon>
						</div>
					</div>
				</div>
			</div>
			<!-- 比例 -->
			<div>
				<p class="font-bold mb-[8px] mt-[24px]">比例</p>
				<div class="flex flex-col space-y-[15px]">
					<n-grid
						:x-gap="12"
						:y-gap="12"
						:cols="4">
						<n-grid-item
							v-for="(tar, i) in vf"
							:key="i"
							:span="tar.label == '自定义' ? '2' : '1'">
							<div
								@click="formState.scale = tar.label"
								:class="{
									'bg-[#0084FF] text-[#fff]': formState.scale == tar.label,
									'border border-[#E8ECEF] dark:bg-[#353944] ':
										formState.scale !== tar.label,
								}"
								class="hover:dark:bg-[#0084FF] dark:border-0 primaryRadius flex items-center justify-center h-[35px] cursor-pointer transition-all ease-linear duration-200 select-none">
								<span v-if="tar.label != '自定义'">
									{{ tar.label }}
								</span>
								<span
									v-if="tar.label == '自定义' && formState.scale != '自定义'">
									{{ tar.label }}
								</span>
								<div
									class="flex items-center gap-[5px]"
									v-if="tar.label == '自定义' && formState.scale == '自定义'">
									<n-input
										:style="{
											background: 'transparent',
										}"
										:show-button="false"
										v-model:value="formState.customW" />
									<span>:</span>
									<n-input
										:style="{
											background: 'transparent',
										}"
										:show-button="false"
										v-model:value="formState.customH" />
								</div>
							</div>
						</n-grid-item>
					</n-grid>
				</div>
				<div class="flex items-center justify-between mt-[24px]">
					<p class="font-bold mb-[8px] mt-[12px] w-[200px]">生成张数</p>
					<n-input-number
						v-model:value="formState.imgCount"
						clearable
						max="4"
						min="0" />
				</div>
				<n-slider
					class="mySlider h-[10px]"
					v-model:value="formState.imgCount"
					:max="4"
					:min="0"
					:step="1" />
				<div class="mt-[24px]">
					<div class="font-bold mb-[8px] mt-[12px] w-[200px] flex items-center">
						图片质量
						<n-popover
							trigger="hover"
							class="w-[230px]">
							<template #trigger>
								<SvgIcon
									icon="ep:question-filled"
									class="text-[#999]"></SvgIcon>
							</template>

							<div class="text-[#999] text-[12px]">
								<p>普通模式：速度更快，张数更多</p>
								<p>高清模式：像素更高，质量更好</p>
							</div>
						</n-popover>
					</div>
					<div class="flex justify-start">
						<div
							v-for="(item, idx) in qualityList"
							:key="idx"
							@click="formState.imgQuality = item.name"
							:class="[
								formState.imgQuality == item.name
									? '!bg-[#0084FF] text-[#fff]'
									: '',
							]"
							class="border mr-[10px] border-[#E8ECEF] dark:border-0 w-[80px] dark:bg-[#353944] hover:dark:bg-[#0084FF] primaryRadius flex items-center justify-center h-[35px] cursor-pointer transition-all ease-linear duration-200 select-none">
							{{ item.name }}
						</div>
					</div>
				</div>
				<div class="mt-[24px]">
					<div class="flex items-center justify-between mt-[24px]">
						<div
							class="font-bold mb-[8px] mt-[12px] w-[200px] flex items-center">
							提示词相关性
						</div>
						<n-input-number
							v-model:value="formState.cfg_scale"
							clearable
							max="30"
							min="0" />
					</div>
				</div>
				<n-slider
					class="mySlider h-[10px]"
					v-model:value="formState.cfg_scale"
					:max="30"
					:min="0"
					:step="1" />
				<div class="mt-[24px]">
					<div class="flex items-center justify-between mt-[24px]">
						<div
							class="font-bold mb-[8px] mt-[12px] w-[200px] flex items-center">
							采样步数
							<n-popover
								trigger="hover"
								class="w-[230px]">
								<template #trigger>
									<SvgIcon
										icon="ep:question-filled"
										class="text-[#999]"></SvgIcon>
								</template>

								<div class="text-[#999] text-[12px]">
									<p>是指生成图的送代步数建议默认</p>
								</div>
							</n-popover>
						</div>
						<n-input-number
							v-model:value="formState.steps"
							clearable
							max="60"
							min="0" />
					</div>
				</div>
				<n-slider
					class="mySlider h-[10px]"
					v-model:value="formState.steps"
					:max="100"
					:min="0"
					:step="1" />
				<template v-if="props.getparam.type == 'img2img'">
					<div class="mt-[24px]">
						<div class="flex items-center justify-between mt-[24px]">
							<div
								class="font-bold mb-[8px] mt-[12px] w-[200px] flex items-center">
								重绘幅度
							</div>
							<n-input-number
								v-model:value="formState.denoisingStrengt"
								clearable
								max="10"
								min="0" />
						</div>
					</div>
					<n-slider
						class="mySlider h-[10px]"
						v-model:value="formState.denoisingStrengt"
						:max="1"
						:min="0"
						:step="0.1" />
				</template>

				<div class="mt-[24px]">
					<div class="flex items-center justify-between mt-[24px] relative">
						<div
							class="font-bold mb-[8px] mt-[12px] w-[200px] flex items-center">
							种子
						</div>
						<n-input v-model:value="formState.seed" />
						<div
							@click="randomSeed"
							class="absolute right-[4px] rounded-md cursor-pointer">
							<SvgIcon icon="ri:dice-line"></SvgIcon>
						</div>
					</div>
				</div>

				<div class="mt-[18px]">
					<div class="font-bold mb-[8px] w-[200px] flex items-center">
						忽略元素
					</div>
					<n-input
						type="textarea"
						v-model:value="formState.negative_prompt"
						placeholder="输入图片中不想出现的词,例如tree,fish等" />
				</div>
			</div>
			<!-- 提示框 -->
			<n-modal
				v-model:show="diaShow"
				class="myMod h-[600px]">
				<n-card
					style="width: 920px"
					title="风格选择"
					:bordered="false"
					size="huge"
					role="dialog"
					aria-modal="true">
					<template #header-extra>
						<div
							class="mt-[-36px] mr-[-20px] text-[20px] cursor-pointer"
							@click="diaShow = false">
							<SvgIcon icon="ep:close-bold"></SvgIcon>
						</div>
					</template>
					<div class="flex">
						<div
							class="mr-[40px] h-[20px] box-content cursor-pointer"
							:class="[isStyle === idx ? 'isAct text-[#0084FF]' : '']"
							v-for="(item, idx) in diaList"
							:key="idx"
							@click="chooseStyle(idx)">
							{{ item.name }}
						</div>
					</div>
					<div class="mt-[35px] flex flex-wrap">
						<div v-for="(item, ii) in imgList">
							<n-checkbox
								v-model:checked="item.disabled"
								style=""
								class="relative z-100 w-[100px] m-[10px] h-[100px]">
								<img
									:src="item.img"
									class="w-[100px] absolute left-[-5px] z-1" />
							</n-checkbox>
						</div>
					</div>
					<template #footer>
						<div class="flex items-center justify-end">
							<div
								class="!bg-[#909399] !text-[#fff] flex flex-col primaryRadius overflow-hidden px-[16px] py-[6px] mr-[10px] cursor-pointer"
								@click="reset">
								重置
							</div>
							<div
								class="!bg-[#0084FF] !text-[#fff] flex flex-col primaryRadius overflow-hidden px-[16px] py-[6px] cursor-pointer"
								@click="comfirm">
								确定
							</div>
						</div>
					</template>
				</n-card>
			</n-modal>
		</template>
		<template v-else-if="isSwitch == 2">
			<!-- 没数据提示 -->
			<template v-if="props.HistoryData.length <= 0">
				<div class="h-full flex flex-col items-center justify-center">
					<img
						src="@/assets/images/empty.png"
						class="w-[40%]" />
					<p class="text-[16px] mt-[28px] mb-[5px]">当前任务是空的哦</p>
					<p class="text-[#999]">在左侧输入描述,创建你的作品吧</p>
				</div>
			</template>
			<!-- 有数据列表 -->
			<div
				v-else
				class="h-[calc(100%-140px)]">
				<!-- 消息提示 -->
				<div
					class="flex relative border-[#E8ECEF] dark:bg-[#353944] primaryRadius overflow-hidden mt-[12px] p-[8px]">
					<SvgIcon
						icon="ep:microphone"
						class="text-[20px] absolute"></SvgIcon>
					<p class="text-[12px] indent-[20px] ml-[2px]">
						自<span class="text-[#0084FF]">2024年5月6日</span>起,将只保留近<span
							class="text-[#0084FF]"
							>90天</span
						>的生成记录,如需长期保留请尽快 <span class="text-[#0084FF]"></span
						><span class="text-[#0084FF]">下载</span>
					</p>
				</div>
				<div class="mt-[24px] h-full">
					<WishScrollBar @touch-end="touchEnds">
						<n-grid
							x-gap="12"
							y-gap="12"
							:cols="2">
							<n-gi
								v-for="(item, i) in props.HistoryData"
								:key="i">
								<div class="w-[100%] backdrop-blur-xl relative group">
									<div
										class="h-[30px] w-full absolute top-[0] backdrop-blur-[20px] rounded-md"></div>
									<template v-if="item.status == 'failed'">
										<!-- 失败盒子 -->
										<div>
											<errorSvg
												:fontSize="12"
												:size="150"
												:msg="item.failedReason" />
											<SvgIcon
												class="absolute right-0 top-0 text-[#0084FF] text-[16px] bg-[#fff] rounded-[10px] opacity-0 group-hover:opacity-100 transition-all duration-300 ease-linear cursor-pointer"
												icon="ep:close-bold"
												@click="delHistory(item.id)"></SvgIcon>
										</div>
									</template>
									<template v-else>
										<template
											v-if="
												item.status == 'waiting' || item.status == 'running'
											">
											<img
												class="primaryRadius w-[300px] m-2 ml-0"
												:class="`${isMobile ? 'w-[240px]' : 'w-[150px]'}`"
												src="../../../assets/loading.gif"
												alt=""
												draggable="false" />
										</template>
										<template v-else>
											<template v-if="item.imgs.length > 0">
												<!-- v-for="(items, i) in item.imgs" -->

												<div class="">
													<img
														:class="[
															isLookAct === item.imgs[0].id
																? 'border border-[#4c8fdb]'
																: '',
														]"
														class="w-[200px] h-[150px]"
														:src="item.imgs[0].imgUrl"
														@click="
															lookImg(
																item.imgs,
																item.imgs[0].imgUrl,
																item.imgs[0].id,
																item
															)
														" />

													<SvgIcon
														class="absolute right-0 top-0 text-[#0084FF] text-[16px] bg-[#fff] rounded-[10px] opacity-0 group-hover:opacity-100 transition-all duration-300 ease-linear cursor-pointer"
														icon="ep:close-bold"
														@click="delHistory(item.id)"></SvgIcon>
												</div>
											</template>
										</template>
									</template>

									<div
										class="h-[30px] w-full absolute bottom-[0] backdrop-blur-[2px] b"></div>
								</div>
							</n-gi>
						</n-grid>
					</WishScrollBar>
				</div>
			</div>
		</template>
	</div>
</template>
<style>
.isAct::after {
	content: '';
	width: 100%;
	height: 3px;
	border-radius: 3px;
	background: #0084ff;
	display: block;
	margin-top: 6px;
}
.n-checkbox .n-checkbox__label {
	width: 150px;
}
.n-checkbox .n-checkbox-box-wrapper {
	z-index: 100;
}
.n-checkbox .n-checkbox-box .n-checkbox-icon {
	border: 1px solid #0084ff;
}
</style>
