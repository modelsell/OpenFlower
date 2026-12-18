<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue'
import sliderComponent from '../charDraw/components/slider.vue'
import { useRoute } from 'vue-router'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { useAuthStore } from '@/store'
import { useMessage, useLoadingBar } from 'naive-ui'
import { applyHistoryListAPI, getImgRce } from '@/api/apply'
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
const { isMobile } = useBasicLayout()
const sdAppId = Number(route.query.id) || 0
const type = route.query.type
const appInfo = localStorage.getItem(`appId-${sdAppId}`)
function readAppInfo(data: string | null): Partial<imgtoimg.RootObject> {
	if (!data) return {}
	try {
		return JSON.parse(data) ?? {}
	} catch {
		return {}
	}
}
const applyData = readAppInfo(appInfo)
const controlnetArr = Array.isArray(applyData.controlnet) ? applyData.controlnet : []
const renderBaseArr = ref(controlnetArr.map(item => item.presetConfig.input_image))
const isHistInfo = ref(false)
interface ResultImage {
	id: number
	imgUrl: string
}
interface DrawHistory {
	id: number
	imgs: ResultImage[]
	status: string
	failedReason?: string
	imgUrl?: string
}
const firstImg = ref<DrawHistory>()
onMounted(() => {
	if (!isLogin.value) return authStore.setLoginDialog(true)
	getHistoryList()
})
watch(isLogin, loggedIn => {
	if (loggedIn) getHistoryList()
	else clearTimeout(timer)
}, { flush: 'post' })

const randomText = ref(applyData.prompt ?? '') //随机生成数据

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
const keyWList = ref<{ name: string }[]>([])
function handleKeyWord(val: { name: string }[]) {
	keyWList.value = val
}
function delKeyWord(i: number) {
	keyWList.value.splice(i, 1)
}
//加载条
const loadingBar = useLoadingBar()

//slider组件ref
const createComp = ref<InstanceType<typeof sliderComponent>>()
const init_images = ref<string[]>([])

async function handleGetData(repaint?: DrawHistory) {
	if (!createComp.value) return
	const settings = createComp.value.formState
	let payload
	if (repaint) {
		payload = { ...repaint }
	} else {
		if (type === 'img2img' && !init_images.value.length) return ms.info('请上传图片')
		if (!randomText.value) return ms.info('请输入正向提示词')
		if (!settings.imgQuality) return ms.info('请选择图片质量')
		payload = {
			...settings,
			sdAppId,
			chinese_prompt: randomText.value,
			init_images: init_images.value,
			...(type === 'controlnet' ? { imgs: renderBaseArr.value } : {}),
			isBase64Img: false,
			scale: settings.scale === '自定义' ? settings.customH + ':' + settings.customW : settings.scale,
			prompt: (await translateChina(randomText.value)).data,
			imgQuality: (await translateChina(settings.imgQuality)).data,
			negative_prompt: settings.negative_prompt ? (await translateChina(settings.negative_prompt)).data : '',
		}
	}
	const notice = ms.loading('正在提交...', { duration: 3000 })
	try {
		const res = await fetchSyncSDQueueAPI(payload)
		if (!res.success) return ms.error(res.message || '提交失败')
		imgViewList.value = []
		mainImg.value = ''
		isHistInfo.value = false
		ms.success('操作成功!')
		loadingBar.start()
		await getHistoryList()
	} finally {
		notice.destroy()
	}
}
const imgViewList = ref<ResultImage[]>([])
const mainImg = ref('')

const selectedImg = ref('')
//选择缩略图
const isImgAct = ref(0)

function chooseImgView(i: number, img: string) {
	isImgAct.value = i
	mainImg.value = img
}
// 查看图片
function checkImg(info: ResultImage[], Img: string, Item: DrawHistory) {
	imgViewList.value = info
	mainImg.value = Img
	selectedImg.value = Img
	//isHistInfo.value = isHist
	isImgAct.value = 0

	//重绘参数
	RepaintParams.value = Item
}
const oprateImg = ref<{ icon: string; tip: string; text?: string }[]>([
	// { text: 'UP', tip: '细节优化' },
	// { text: 'HD', tip: '无损高清' },
	{ icon: 'clarity:upload-cloud-line', tip: '发布' },
	{ icon: 'ep:brush', tip: '重绘' },
	{ icon: 'ep:download', tip: '下载图片' },
])
const RepaintParams = ref<DrawHistory>()
async function chooseOprate(tip: string) {
	if (tip == '细节优化') {
	} else if (tip == '发布') {
		const id = imgViewList.value[isImgAct.value]?.id
		if (!id) return
		const res = await getImgRce({ id })
		if (res.success) {
			ms.success('发布成功')
		} else {
			ms.error(res.data)
		}
	} else if (tip == '重绘') {
		if (RepaintParams.value) await handleGetData(RepaintParams.value)
	} else if (tip == '收藏图片') {
	} else if (tip == '下载图片') {
		downloadFileSimple(mainImg.value)
	}
}

//生成返回图片
const statusImg = ref('')
const statusMsg = ref('')

function createImg(val: DrawHistory) {
	statusImg.value = val.status
	statusMsg.value = val.failedReason ?? ''
	if (val.status === 'successed' && val.imgUrl) mainImg.value = val.imgUrl
}
const HistoryData = ref<DrawHistory[]>([])
const HistoryCount = ref(0)
function openHist(val: boolean) {
	isHistInfo.value = val
	getNullList()
}
let timer: ReturnType<typeof setTimeout> | undefined
async function getHistoryList() {
	clearTimeout(timer)
	if (!createComp.value) return
	const { data } = await applyHistoryListAPI({
		page: createComp.value.page,
		pageSize: createComp.value.pageSize,
	})
	if (!createComp.value || !isLogin.value) return
	const { rows = [], count = 0 }: WishRsp.BaseList<DrawHistory> = data
	HistoryData.value = rows
	HistoryCount.value = count
	const pending = rows.find(item => ['submitted', 'waiting', 'running'].includes(item.status))
	if (pending) timer = setTimeout(getHistoryList, 3000)
	else loadingBar.finish()
	firstImg.value = pending ?? rows[0]
	getNullList()
}
function getNullList() {
	const current = isHistInfo.value ? undefined : firstImg.value
	RepaintParams.value = current
	imgViewList.value = current?.imgs ?? []
	isImgAct.value = 0
	mainImg.value = imgViewList.value[0]?.imgUrl ?? ''
	statusImg.value = current?.status ?? ''
	statusMsg.value = current?.failedReason ?? ''
}
onBeforeUnmount(() => clearTimeout(timer))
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
