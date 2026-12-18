<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue'
import sliderComponent from '../charDraw/components/slider.vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/store'
import { useMessage, useLoadingBar } from 'naive-ui'
import type { MessageReactive } from 'naive-ui'
import { applyHistoryListAPI, delapplyHistoryAPI, getImgRce } from '@/api/apply'
import { fetchSyncSDQueueAPI } from '@/api/apply'
import { translateChina } from '@/api'
import WishUploadImgs from '@/components/common/WishUpload.vue'
import callWorldDreaw from '../image/components/callWorldDreaw.vue' //关键词
import { downloadFileSimple } from '@/utils/wishCommon' //下载
const authStore = useAuthStore()
const ms = useMessage()
const route = useRoute()
const isLogin = computed(() => authStore.isLogin)
// 接收传参
const sdAppId = computed(() => route.query.id)

const appInfo: string = localStorage.getItem(`appId-${sdAppId.value}`) as string
// const type = 'text2img'
const type = route.query.type

const controlnetArr = ref<imgtoimg.controlnet[]>([])
const applyItem = ref<imgtoimg.RootObject>()
const applyData = JSON.parse(appInfo)
let isHistInfo = ref(false)

const renderBase64Arr = ref([])
let messageReactive: MessageReactive | null = null
const renderBaseArr = ref<
	{
		img: string
	}[]
>([])
const fisrtImg = ref({})
function checkRoute() {
	if (isLogin.value) return
	authStore.setLoginDialog(true)
}
onMounted(async () => {
	await checkRoute()
	// isHistInfo.value = true

	await getHistoryList()
	fisrtImg.value = {}
	getNullList()
	const appInfoTemp = JSON.parse(appInfo)
	//console.log('appInfoTemp', appInfoTemp)
	applyItem.value = appInfoTemp

	if (appInfoTemp) {
		const { controlnet } = appInfoTemp
		controlnetArr.value = JSON.parse(appInfo)
			.controlnet as imgtoimg.controlnet[]

		const arrBase: string[] = JSON.parse(appInfo).controlnet.map(
			(item: any) => {
				// return item.input_image
				//console.log('item', item.presetConfig.input_image)
				renderBaseArr.value.push(item.presetConfig.input_image)
				return item.presetConfig.input_image
			}
		)

		renderBase64Arr.value = arrBase
		//正提示词
		if (appInfoTemp.prompt) {
			randomText.value = appInfoTemp.prompt
		}
	}
	// console.log('我的', applyItem.value)
})

const randomText = ref('') //随机生成数据

const drawKeywords = reactive({
	cnKeyWords: '',
	enKeyWords: '',
})
watch(
	() => drawKeywords,
	() => {
		const { enKeyWords } = drawKeywords
		enKeyWords && (randomText.value += enKeyWords)
	},
	{
		deep: true,
		immediate: true,
	}
)
//关键词弹窗控制
const diaShow = ref(false)
const callWoldDrawerShow = ref(false)

function closeDia() {
	diaShow.value = false
}
function openDia() {
	diaShow.value = true
}
//关键词列表
let keyWList = ref([])
//接收关键词
function handleKeyWord(val) {
	keyWList.value = val
}
//删除关键词
function delKeyWord(i) {
	keyWList.value.splice(i, 1)
}

//删除选中的图片
function delImg(idx) {
	selectImg.value.splice(idx, 1)
}
//加载条
const loadingBar = useLoadingBar()
const disabledRef = ref(true)

//slider组件ref
const createComp = ref<InstanceType<typeof sliderComponent>>()
let formList = ref({
	isBase64Img: false,
})
let init_images = ref([])

//生成
async function handleGetData() {
	//是否重绘
	if (Repaint.value) {
		//formList.value = imgViewList.value[isImgAct.value]
		formList.value = { ...RepaintParams.value }
	} else {
		formList.value = createComp.value.formState
		formList.value.sdAppId = sdAppId.value
		formList.value.chinese_prompt = randomText.value
		formList.value.init_images = init_images.value

		if (type == 'controlnet') {
			formList.value.imgs = renderBaseArr.value
		} else if (type == 'img2img' && init_images.value.length <= 0) {
			return ms.info('请上传图片')
		}
		if (!randomText.value) {
			return ms.info('请输入正向提示词')
		}
		if (!formList.value.imgQuality) {
			return ms.info('请选择图片质量')
		}
		formList.value.isBase64Img = false
		if (formList.value.scale == '自定义') {
			formList.value.scale =
				formList.value.customH + ':' + formList.value.customW
		}
		await translateChina(randomText.value).then((res) => {
			formList.value.prompt = res.data
		})
		await translateChina(formList.value.imgQuality).then((res) => {
			formList.value.imgQuality = res.data
		})
		if (formList.value.negative_prompt) {
			await translateChina(formList.value.negative_prompt).then((res) => {
				formList.value.negative_prompt = res.data
			})
		}
	}
	console.log('参数', formList.value)

	// if (!formList.value.negative_prompt) {
	// 	return ms.info('请输入忽略词')
	// }

	messageReactive = ms.loading('正在提交...', {
		duration: 3000,
	})
	console.log('参数', formList.value)
	fetchSyncSDQueueAPI(formList.value).then((res) => {
		console.log('结果', res.success)
		// const { success, data } = res

		if (res.success) {
			imgViewList.value = []
			mainImg.value = ''
			messageReactive.destroy()
			messageReactive = null
			ms.success('操作成功!', {
				type: 'success',
				duration: 1000,
				onAfterLeave() {
					loadingBar.start()
					disabledRef.value = false
					getHistoryList()
					isHistInfo.value = false
					mainImg.value = ''
				},
			})
		} else {
			console.log('失败了', messageReactive)
		}
	})
}
const imgViewList = ref([])
const mainImg = ref('')
//mainImg.value = applyItem.value.imgUrl

const selectedImg = ref('')
//选择缩略图
const isImgAct = ref(0)

function chooseImgView(i: number, img: string) {
	isImgAct.value = i
	mainImg.value = img
}
// 查看图片
function checkImg(info: any, Img: string, Item: any) {
	imgViewList.value = info
	mainImg.value = Img
	selectedImg.value = Img
	//isHistInfo.value = isHist
	isImgAct.value = 0

	//重绘参数
	RepaintParams.value = Item
}
const oprateImg = ref([
	// { text: 'UP', tip: '细节优化' },
	// { text: 'HD', tip: '无损高清' },
	{ icon: 'clarity:upload-cloud-line', tip: '发布' },
	{ icon: 'ep:brush', tip: '重绘' },
	{ icon: 'ep:download', tip: '下载图片' },
])
const Repaint = ref(false)
const RepaintParams = ref({})
async function chooseOprate(tip: string) {
	if (tip == '细节优化') {
	} else if (tip == '发布') {
		const id = imgViewList.value[isImgAct.value].id
		const res: ResData = await getImgRce({ id })
		if (res.success) {
			ms.success('发布成功')
		} else {
			ms.error(res.data)
		}
	} else if (tip == '重绘') {
		Repaint.value = true
		handleGetData()
	} else if (tip == '收藏图片') {
	} else if (tip == '下载图片') {
		downloadFileSimple(mainImg.value)
	}
}

//生成返回图片
const statusImg = ref('')
const statusMsg = ref('')

function createImg(val: any) {
	console.log('这是返回的图片信息', val)
	statusImg.value = val.status
	statusMsg.value = val.failedReason
	console.log('状态', statusImg.value)

	if (val.status == 'successed') {
		mainImg.value = val.imgUrl
	}
}
const HistoryData = ref([])
const HistoryCount = ref(0)
// console.log('pages', createComp.value)

function openHist(val: boolean) {
	isHistInfo.value = val
	console.log('val', val)
	getNullList()
}
//获取列表
// const page =
// const pageSize =
let isLoopIn = false
let timer: any = null
const getHistoryList = async () => {
	isLoopIn = true
	const { data } = await applyHistoryListAPI({
		page: createComp.value.page,
		pageSize: createComp.value.pageSize,
	})
	const { rows, count } = data
	HistoryData.value = rows
	HistoryCount.value = count
	const curList = HistoryData.value.filter((item: any) =>
		['submitted', 'waiting', 'running'].includes(item.status)
	)
	const isTrue = ref()

	if (curList.length > 0) {
		timer = setTimeout(() => {
			getHistoryList()
		}, 3000)
		isTrue.value = true
	} else {
		isTrue.value = false
		isLoopIn = false
		loadingBar.finish()
		disabledRef.value = true
	}
	if (isTrue.value) {
		fisrtImg.value = curList.slice(0, 1)[0]
	} else {
		fisrtImg.value = HistoryData.value.slice(0, 1)[0]
	}
	console.log(44, isTrue.value)
	getNullList()
}
const getNullList = () => {
	console.log(55, isHistInfo.value)
	if (isHistInfo.value) {
		fisrtImg.value = {}
	}
	if (fisrtImg.value && JSON.stringify(fisrtImg.value) != '{}') {
		console.log('imgs', fisrtImg.value)

		if (fisrtImg.value.imgs.length > 0) {
			imgViewList.value = fisrtImg.value.imgs
			mainImg.value = fisrtImg.value.imgs[0].imgUrl
		}
		statusImg.value = fisrtImg.value.status
		statusMsg.value = fisrtImg.value.failedReason
		//console.log('这是请求的第一个状态', statusImg.value)
	} else {
		imgViewList.value = []
		mainImg.value = ''
		statusImg.value = ''
		statusMsg.value = ''
	}
}
onBeforeUnmount(() => {
	clearTimeout(timer)
})

//study
</script>

<template>
	<div
		class="w-full h-full flex justify-center items-center"
		v-if="!isLogin">
		<n-button
			@click="authStore.setLoginDialog(true)"
			type="primary">
			去登录
		</n-button>
	</div>
	<div
		v-else
		class="flex bg-[#F7F7FA] dark:bg-[#141718]"
		style="height: 100%">
		<callWorldDreaw
			v-model:show="callWoldDrawerShow"
			isType="sd"
			v-model:cnKeyWords="drawKeywords.cnKeyWords"
			v-model:enKeyWords="drawKeywords.enKeyWords" />

		<div
			class="flex-1 flex flex-col shadow-[1px_0_18px_#e0e0e0] dark:shadow-[1px_0_18px_#333] justify-between pb-[24px] items-center justify-center pt-[8vh] px-[60px] cursor-pointer relative">
			<!-- 图生图 -->
			<template v-if="type == 'img2img'">
				<div class="flex relative">
					<div class="my_box">
						<WishUploadImgs
							:max="1"
							:isBase64Img="false"
							v-model:url-list="init_images" />
					</div>
					<div class="my_box relative">
						<div class="img_box bg-white dark:bg-[#212121]">
							<div class="draw_cont">
								<template v-if="mainImg">
									<n-image
										:src="mainImg"
										alt="" />
								</template>
								<template v-else>
									<template v-if="statusImg == 'failed'">
										<!-- 失败盒子 -->
										<div>
											<errorSvg :msg="statusMsg" />
										</div>
									</template>
									<template
										v-else-if="
											statusImg == 'waiting' ||
											statusImg == 'running' ||
											statusImg == 'submitted'
										">
										<div class="flex flex-col items-center">
											<img
												class="primaryRadius w-[300px] m-2 ml-0"
												:class="`${isMobile ? 'w-[240px]' : 'w-full'}`"
												src="../../assets/loading.gif"
												alt=""
												draggable="false" />
											<div class="text-[16px]">排队中...</div>
										</div>
									</template>
									<template v-else>
										<n-image
											:src="mainImg"
											alt="" />
									</template>
								</template>
							</div>
						</div>
						<div v-show="mainImg">
							<!-- 操作 -->
							<div
								class="absolute right-[-50px] top-0"
								v-if="isImgAct !== 3">
								<div
									v-for="(item, i) in oprateImg"
									:key="i"
									@click="chooseOprate(item.tip)"
									class="rounded-md mt-[10px] text-[18px] px-[3px] py-[2px] bg-[#c2c2c2] hover:bg-[#949494] dark:bg-[#373737] text-[#fff]">
									<n-popover
										trigger="hover"
										placement="right">
										<template #trigger>
											<template v-if="item.text">
												{{ item.text }}{{}}
											</template>
											<template v-else>
												<SvgIcon
													class="text-[28px] px-[3px] py-[2px]"
													:icon="item.icon"></SvgIcon>
											</template>
										</template>
										<span>{{ item.tip }}</span>
									</n-popover>
								</div>
							</div>
						</div>
					</div>
				</div>
			</template>
			<!-- 文生图 -->
			<template v-else-if="type == 'text2img'">
				<div class="my_box_text relative">
					<div class="img_box bg-white dark:bg-[#212121]">
						<div class="draw_cont">
							<template v-if="mainImg">
								<n-image
									:src="mainImg"
									alt="" />
							</template>
							<template v-else>
								<template v-if="statusImg == 'failed'">
									<!-- 失败盒子 -->
									<div>
										<errorSvg :msg="statusMsg" />
									</div>
								</template>
								<template
									v-else-if="
										statusImg == 'waiting' ||
										statusImg == 'running' ||
										statusImg == 'submitted'
									">
									<div class="flex flex-col items-center">
										<img
											class="primaryRadius w-[300px] m-2 ml-0"
											:class="`${isMobile ? 'w-[240px]' : 'w-full'}`"
											src="../../assets/loading.gif"
											alt=""
											draggable="false" />
										<div class="text-[16px]">
											{{ statusImg == 'waiting' ? '排队中...' : '生成中...' }}
										</div>
										<!-- <n-progress
											type="line"
											:percentage="60"
											:indicator-placement="'inside'"
											processing /> -->
									</div>
								</template>
								<template v-else>
									<n-image
										:src="mainImg"
										alt="" />
								</template>
							</template>
							<!-- <div class="item_img">
								<div class="img_item">

								</div>
							</div> -->
						</div>
					</div>
					<div v-show="mainImg">
						<!-- 操作 -->
						<div
							class="absolute right-[-50px] top-0"
							v-if="isImgAct !== 3">
							<div
								v-for="(item, i) in oprateImg"
								:key="i"
								@click="chooseOprate(item.tip)"
								class="rounded-md mt-[10px] text-[18px] px-[3px] py-[2px] bg-[#c2c2c2] hover:bg-[#949494] dark:bg-[#373737] text-[#fff]">
								<n-popover
									trigger="hover"
									placement="right">
									<template #trigger>
										<template v-if="item.text">
											{{ item.text }}
										</template>
										<template v-else>
											<SvgIcon
												class="text-[28px] px-[3px] py-[2px]"
												:icon="item.icon"></SvgIcon>
										</template>
									</template>
									<span>{{ item.tip }}</span>
								</n-popover>
							</div>
						</div>
					</div>
				</div>
			</template>
			<!-- 控制器生图 -->
			<!-- :default-value="controlnetArr[0].name" -->
			<template v-else>
				<n-tabs
					v-if="controlnetArr.length > 0"
					type="line"
					animated>
					<n-tab-pane
						v-for="(item, i) in controlnetArr"
						:key="i"
						:name="item.name"
						:tab="item.name"
						display-directive="show">
						<div class="flex justify-center">
							<div class="my_box">
								<WishUploadImgs
									:key="i"
									:max="1"
									:isBase64Img="false"
									v-model:url="renderBaseArr[i]">
								</WishUploadImgs>
							</div>

							<div class="my_box relative">
								<div class="img_box bg-white dark:bg-[#212121]">
									<div class="draw_cont">
										<template v-if="mainImg">
											<n-image
												:src="mainImg"
												alt="" />
										</template>
										<template v-else>
											<template v-if="statusImg == 'failed'">
												<!-- 失败盒子 -->
												<div>
													<errorSvg :msg="statusMsg" />
												</div>
											</template>
											<template
												v-else-if="
													statusImg == 'waiting' ||
													statusImg == 'running' ||
													statusImg == 'submitted'
												">
												<div class="flex flex-col items-center">
													<img
														class="primaryRadius w-[300px] m-2 ml-0"
														:class="`${isMobile ? 'w-[240px]' : 'w-full'}`"
														src="../../assets/loading.gif"
														alt=""
														draggable="false" />
													<div class="text-[16px]">排队中...</div>
												</div>
											</template>
											<template v-else-if="statusImg == 'succeeded'">
												<n-image
													:src="mainImg"
													alt="" />
											</template>
										</template>

										<!-- <div class="item_img">
								<div class="img_item">

								</div>
							</div> -->
									</div>
								</div>
								<div v-show="mainImg">
									<!-- 操作 -->
									<div
										class="absolute right-[-50px] top-0"
										v-if="isImgAct !== 3">
										<div
											v-for="(item, i) in oprateImg"
											:key="i"
											@click="chooseOprate(item.tip)"
											class="rounded-md mt-[10px] text-[18px] px-[3px] py-[2px] bg-[#c2c2c2] hover:bg-[#949494] dark:bg-[#373737] text-[#fff]">
											<n-popover
												trigger="hover"
												placement="right">
												<template #trigger>
													<template v-if="item.text">
														{{ item.text }}
													</template>
													<template v-else>
														<SvgIcon
															class="text-[28px] px-[3px] py-[2px]"
															:icon="item.icon"></SvgIcon>
													</template>
												</template>
												<span>{{ item.tip }}</span>
											</n-popover>
										</div>
									</div>
								</div>
							</div>
						</div>
					</n-tab-pane>
				</n-tabs>
			</template>
			<!--缩略图 -->
			<div class="flex justify-center h-[62px] mt-[25px]">
				<template v-if="imgViewList.length > 0">
					<!-- <img
						v-if="imgViewList.length !== 1"
						@click="chooseImgView(3, selectedImg)"
						:class="[isImgAct === 3 ? 'border border-[#0084ff] ' : '']"
						class="w-[50px] h-[50px] mr-[10px]"
						:src="selectedImg"
						alt="" /> -->
					<div
						class="flex justify-center w-[50px] h-[50px] mr-[10px] rounded-md"
						:class="[isImgAct === i ? 'border-2 border-[--primaryColor] ' : '']"
						v-for="(imgItem, i) in imgViewList"
						:key="i"
						@click="chooseImgView(i, imgItem.imgUrl)">
						<img :src="imgItem.imgUrl" />
					</div>
				</template>
			</div>
			<!-- 输入框部分 -->
			<div class="flex flex-col items-start w-full">
				<div class="flex">
					<div
						class="border border-[#E8ECEF] flex-col primaryRadius overflow-hidden px-[12px] mr-[15px] py-[2px] cursor-pointer mb-[12px] hover:border-[--primaryColor] hover:text-[--primaryColor] hover:shadow-lg shadow-blue-500/50 transition-transform duration-200 ease-linear"
						@click="callWoldDrawerShow = true">
						关键词推荐
					</div>
					<div class="flex flex-wrap">
						<div
							class="flex items-center justify-between border primaryRadius h-[28px] border-[--primaryColor] text-[--primaryColor] mr-[10px] px-[10px]"
							v-for="(item, i) in keyWList"
							:key="i">
							{{ item.name }}
							<SvgIcon
								icon="ep:close-bold"
								class="text-[--primaryColor] ml-[4px] hover:bg-[#fff] dark: hover:bg-[#fff] rounded-[10px] cursor-pointer"
								@click="delKeyWord(i)"></SvgIcon>
						</div>
					</div>
				</div>
				<!-- <div
					class="border rounded-[4px] border-[#0084FF] h-[36px] p-[0_15px_0_8px] flex items-center justify-between cursor-pointer">
					<SvgIcon
						icon="ep:refresh"
						class="mr-[10px] text-[20px]"></SvgIcon>
					<p
						class="text-[12px]"
						@click="choose_txt">
						{{ randomText }}
					</p>
				</div> -->
				<div class="flex w-full flex-1 items-center mt-[10px]">
					<n-input
						class="mr-[16px] !text-[#333] w-[80%]"
						v-model:value="randomText"
						placeholder="请输入生成文案" />
					<button
						class="w-[100px] h-[38px] rounded-[4px] text-center justify-center bg-[--primaryColor] text-[#fff] text-[16px]"
						@click="handleGetData()">
						生成
					</button>
				</div>
			</div>
		</div>
		<div class="w-[360px] min-w-[360px]">
			<sliderComponent
				:timer="timer"
				:getparam="applyData"
				ref="createComp"
				:HistoryData="HistoryData"
				:HistoryCount="HistoryCount"
				:getModel="'img'"
				:getHistoryList="getHistoryList"
				@createImg="createImg"
				@checkImg="checkImg"
				@openHist="openHist" />
		</div>
		<!-- 关键词提示 -->
		<keyWord
			:diaShow="diaShow"
			:closeDia="closeDia"
			@updateKeyWord="handleKeyWord" />
	</div>
</template>
<style>
.my_box {
	aspect-ratio: 1 / 1;
	border-radius: 10px;
	box-shadow: inset 0 0 2px #4d4d4d;
	margin: 0 5px;
	position: relative;
	width: calc(100vh - 500px);
}
.my_box .n-upload {
	width: 100%;
	height: 100%;
}
.my_box .n-upload-file-list.n-upload-file-list--grid {
	display: block;
	width: 100%;
	height: 100%;
}
.my_box .n-upload-trigger.n-upload-trigger--image-card {
	width: 100%;
	height: 100%;
}
.my_box
	.n-upload-file-list
	.n-upload-file.n-upload-file--error-status.n-upload-file--image-card-type {
	width: 100%;
	height: 100%;
	border: transparent;
}
.my_box .n-upload-file-list .n-upload-file.n-upload-file--image-card-type {
	width: 100%;
	height: 100%;
}
.my_box_text .n-image {
	width: calc(100vh - 300px);
}
.my_box_text {
	aspect-ratio: 1 / 1;
	border-radius: 10px;
	box-shadow: inset 0 0 2px #4d4d4d;
	margin: 0 10px;
	position: relative;
	width: calc(100vh - 300px);
	display: flex;
	align-items: center;
	justify-content: center;
}
.my_input {
	flex: 1;
	height: 44px;
	width: 100%;
	border: 0;
	outline: none;
	border-radius: 4px;
	padding: 0 16px;
	background: rgba(255, 255, 255, 0.1);
	color: #fff;
	font-size: 14px;
	font-weight: 600;
}
.mySelect {
	height: 40px;
	align-items: center;
	display: flex;
}
.mySelect .n-select {
	height: 30px;
	line-height: 30px;
	border-radius: 5px;
	margin-right: 10px;
}
.mySelect .n-base-selection-label {
	background-color: transparent;
}
.mySelect .n-base-selection .n-base-selection-label .n-base-selection-input {
	margin-top: -4px;
}
.mySelect .n-base-selection .n-base-selection__border {
	border: transparent;
}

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

.img_box {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	padding-bottom: 100%;
	box-shadow: 0 0 2px #4d4d4d;
	border-radius: 6px;
	overflow: hidden;
}
.draw_cont {
	position: absolute;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	display: flex;
	align-items: center;
	justify-content: center;
}
.item_img {
	width: 100%;
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
}
.img_item {
	position: relative;
	width: 100%;
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
}
</style>
