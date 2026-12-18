<script lang="ts" setup>
import ConfigNumberInput from '@/components/ConfigNumberInput.vue'
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'

import WishEditor from '@/components/WishEditor.vue'
import WishInputTags from '@/components/WishInputTags.vue'
import IconifyIcon from '@/components/IconifyIcon/index.vue'

import apiConfig from '@/api/modules/config'

type lumaPlatform =
	| 'lumaGo'
	| 'lumaOther'
	| 'lumaYiFeng'
	| 'lumaGPTNB'
	| 'lumaBlt'
	| 'lumaBigModel'

const formInline = reactive<{
	lumaPlatform: lumaPlatform
	lumaStatus: string
	lumaUrl: string
	lumaPrice: number
	lumaToken: string
	lumaNotice: string

	lumaBigModelStatus: string
	lumaBigModelUrl: string
	lumaBigModelToken: string
	lumaBigModelPrice: string

	lumaRunwayModelStatus: string
	lumaRunwayModelUrl: string
	lumaRunwayModelToken: string
	lumaRunwayModelPrice5: string
	lumaRunwayModelPrice10: string

	lumaPikaModelStatus: string
	lumaPikaModelUrl: string
	lumaPikaModelToken: string
	lumaPikaModelPrice: string

	// Sora2
	sora2Status: string
	sora2Url: string
	sora2Token: string
	sora2Price: string
	veoStatus: string
	veoUrl: string
	veoToken: string
	veo31Price: string
	veo31ProPrice: string
	veo31ComponentsPrice: string
	grokStatus: string
	grokUrl: string
	grokToken: string
	grokPrice6: string
	grokPrice10: string

	seedanceStatus: string
	seedanceUrl: string
	seedanceToken: string
	seedanceLitePrice_5_480p: string
	seedanceLitePrice_5_720p: string
	seedanceLitePrice_5_1080p: string
	seedanceLitePrice_10_480p: string
	seedanceLitePrice_10_720p: string
	seedanceLitePrice_10_1080p: string
	seedanceProPrice_5_480p: string
	seedanceProPrice_5_720p: string
	seedanceProPrice_5_1080p: string
	seedanceProPrice_10_480p: string
	seedanceProPrice_10_720p: string
  seedanceProPrice_10_1080p: string
	seedance20Price_5_480p: string
	seedance20Price_5_720p: string
	seedance20Price_5_1080p: string
	seedance20Price_10_480p: string
	seedance20Price_10_720p: string
	seedance20Price_10_1080p: string
	seedance20TokenBase: string
	seedance20FloatingRatio: string


  // 可灵配置
	kelingStatus: string
	kelingUrl: string
	kelingToken: string
	kelingPrice5: string
	kelingPrice10: string
	[key: string]: any
  kelingStdPrice5: string
  kelingStdPrice10: string
  kelingProPrice5: string
  kelingProPrice10: string
  kelingV25TurboStdPrice5: string
  kelingV25TurboStdPrice10: string
  kelingV25TurboProPrice5: string
  kelingV25TurboProPrice10: string
  kelingV21StdPrice5: string
  kelingV21StdPrice10: string
  kelingV21ProPrice5: string
  kelingV21ProPrice10: string
  kelingV16StdPrice5: string
  kelingV16StdPrice10: string
  kelingV16ProPrice5: string
  kelingV16ProPrice10: string
  kelingV26StdPrice5: string
  kelingV26StdPrice10: string
  kelingV26ProPrice5: string
  kelingV26ProPrice10: string
  kelingO1StdPrice5: string
  kelingO1StdPrice10: string
  kelingO1ProPrice5: string
  kelingO1ProPrice10: string
  viduStatus: string
  viduUrl: string
  viduToken: string
  viduQ2Price_5_540p: string
  viduQ2Price_5_720p: string
  viduQ2Price_5_1080p: string
  viduQ2Price_10_540p: string
  viduQ2Price_10_720p: string
  viduQ2Price_10_1080p: string
  viduQ2ProPrice_5_540p: string
  viduQ2ProPrice_5_720p: string
  viduQ2ProPrice_5_1080p: string
  viduQ2ProPrice_10_540p: string
  viduQ2ProPrice_10_720p: string
  viduQ2ProPrice_10_1080p: string
  viduQ2TurboPrice_5_540p: string
  viduQ2TurboPrice_5_720p: string
  viduQ2TurboPrice_5_1080p: string
  viduQ2TurboPrice_10_540p: string
  viduQ2TurboPrice_10_720p: string
  viduQ2TurboPrice_10_1080p: string
  viduQ3ProPrice_5_540p: string
  viduQ3ProPrice_5_720p: string
  viduQ3ProPrice_5_1080p: string
  viduQ3ProPrice_10_540p: string
  viduQ3ProPrice_10_720p: string
  viduQ3ProPrice_10_1080p: string
  viduQ3TurboPrice_5_540p: string
  viduQ3TurboPrice_5_720p: string
  viduQ3TurboPrice_5_1080p: string
  viduQ3TurboPrice_10_540p: string
  viduQ3TurboPrice_10_720p: string
  viduQ3TurboPrice_10_1080p: string
  minimaxStatus: string
  minimaxUrl: string
  minimaxToken: string
  minimaxHailuo23Price768P6: string
  minimaxHailuo23Price1080P6: string
  minimaxHailuo23Price768P10: string
  minimaxHailuo23FastPrice768P6: string
  minimaxHailuo23FastPrice1080P6: string
  minimaxHailuo23FastPrice768P10: string
  minimaxS2V01Price: string
}>({
	lumaStatus: '0',
	lumaUrl: '', //   中转url
	lumaPrice: 0,
	lumaPlatform: 'lumaGo',
	lumaToken: '',
	lumaNotice: '',

	lumaBigModelStatus: '0',
	lumaBigModelUrl: 'https://open.bigmodel.cn',
	lumaBigModelToken: '',
	lumaBigModelPrice: '',

	lumaRunwayModelStatus: '0',
	lumaRunwayModelUrl: 'https://api.gptnb.ai',
	lumaRunwayModelToken: '',
	lumaRunwayModelPrice5: '',
	lumaRunwayModelPrice10: '',
	runwayPlatform: '',
	all_video_integral_type: 'mjDraw',

	lumaPikaModelStatus: '0',
	lumaPikaModelUrl: '',
	lumaPikaModelToken: '',
	lumaPikaModelPrice: '',

	sora2Status: '0',
	sora2Url: '',
	sora2Token: '',
	sora2Price: '',
	veoStatus: '0',
	veoUrl: '',
	veoToken: '',
	veo31Price: '',
	veo31ProPrice: '',
	veo31ComponentsPrice: '',
	grokStatus: '0',
	grokUrl: 'https://www.modelsell.com',
	grokToken: '',
	grokPrice6: '',
	grokPrice10: '',

	seedanceStatus: '0',
	seedanceUrl: '',
	seedanceToken: '',
	seedanceLitePrice_5_480p: '',
	seedanceLitePrice_5_720p: '',
	seedanceLitePrice_5_1080p: '',
	seedanceLitePrice_10_480p: '',
	seedanceLitePrice_10_720p: '',
	seedanceLitePrice_10_1080p: '',
	seedanceProPrice_5_480p: '',
	seedanceProPrice_5_720p: '',
	seedanceProPrice_5_1080p: '',
	seedanceProPrice_10_480p: '',
	seedanceProPrice_10_720p: '',
  seedanceProPrice_10_1080p: '',
	seedance20Price_5_480p: '',
	seedance20Price_5_720p: '',
	seedance20Price_5_1080p: '',
	seedance20Price_10_480p: '',
	seedance20Price_10_720p: '',
	seedance20Price_10_1080p: '',
	seedance20TokenBase: '',
	seedance20FloatingRatio: '',

	wanStatus: '0',
	wanUrl: '',
	wanToken: '',
	wan22Price_5_480P: '',
	wan22Price_5_720P: '',
	wan22Price_5_1080P: '',
	wan22Price_10_480P: '',
	wan22Price_10_720P: '',
	wan22Price_10_1080P: '',
	wan25Price_5_480P: '',
	wan25Price_5_720P: '',
	wan25Price_5_1080P: '',
	wan25Price_10_480P: '',
	wan25Price_10_720P: '',
	wan25Price_10_1080P: '',
	wan26Price_5_720P: '',
	wan26Price_5_1080P: '',
	wan26Price_10_720P: '',
	wan26Price_10_1080P: '',
	wan26Price_15_720P: '',
	wan26Price_15_1080P: '',
	wan27Base1080P: '',
	wan27Step1080P: '',
	wan27Base720P: '',
	wan27Step720P: '',
	happyhorseRate720P: '',
	happyhorseRate1080P: '',


	kelingStatus: '',
	kelingUrl: '',
	kelingToken: '',
  kelingStdPrice5: '',
  kelingStdPrice10: '',
  kelingProPrice5: '',
  kelingProPrice10: '',
  kelingPrice5: '', // 添加缺失的属性
  kelingPrice10: '' // 添加缺失的属性
  ,
  kelingV25TurboStdPrice5: '',
  kelingV25TurboStdPrice10: '',
  kelingV25TurboProPrice5: '',
  kelingV25TurboProPrice10: '',
  kelingV21StdPrice5: '',
  kelingV21StdPrice10: '',
  kelingV21ProPrice5: '',
  kelingV21ProPrice10: '',
  kelingV16StdPrice5: '',
  kelingV16StdPrice10: '',
  kelingV16ProPrice5: '',
  kelingV16ProPrice10: '',
  kelingV26StdPrice5: '',
  kelingV26StdPrice10: '',
  kelingV26ProPrice5: '',
  kelingV26ProPrice10: '',
  kelingO1StdPrice5: '',
  kelingO1StdPrice10: '',
  kelingO1ProPrice5: '',
  kelingO1ProPrice10: '',
  viduStatus: '0',
  viduUrl: '',
  viduToken: '',
  viduQ2Price_5_540p: '',
  viduQ2Price_5_720p: '',
  viduQ2Price_5_1080p: '',
  viduQ2Price_10_540p: '',
  viduQ2Price_10_720p: '',
  viduQ2Price_10_1080p: '',
  viduQ2ProPrice_5_540p: '',
  viduQ2ProPrice_5_720p: '',
  viduQ2ProPrice_5_1080p: '',
  viduQ2ProPrice_10_540p: '',
  viduQ2ProPrice_10_720p: '',
  viduQ2ProPrice_10_1080p: '',
  viduQ2TurboPrice_5_540p: '',
  viduQ2TurboPrice_5_720p: '',
  viduQ2TurboPrice_5_1080p: '',
  viduQ2TurboPrice_10_540p: '',
  viduQ2TurboPrice_10_720p: '',
  viduQ2TurboPrice_10_1080p: '',
  viduQ3ProPrice_5_540p: '',
  viduQ3ProPrice_5_720p: '',
  viduQ3ProPrice_5_1080p: '',
  viduQ3ProPrice_10_540p: '',
  viduQ3ProPrice_10_720p: '',
  viduQ3ProPrice_10_1080p: '',
  viduQ3TurboPrice_5_540p: '',
  viduQ3TurboPrice_5_720p: '',
  viduQ3TurboPrice_5_1080p: '',
  viduQ3TurboPrice_10_540p: '',
  viduQ3TurboPrice_10_720p: '',
  viduQ3TurboPrice_10_1080p: '',
  minimaxStatus: '0',
  minimaxUrl: '',
  minimaxToken: '',
  minimaxHailuo23Price768P6: '',
  minimaxHailuo23Price1080P6: '',
  minimaxHailuo23Price768P10: '',
  minimaxHailuo23Price1080P10: '',
  minimaxHailuo23FastPrice768P6: '',
  minimaxHailuo23FastPrice1080P6: '',
  minimaxHailuo23FastPrice768P10: '',
  minimaxHailuo23FastPrice1080P10: '',
  minimaxS2V01Price: ''
})
const rules = ref<FormRules>({})

const formRef = ref<FormInstance>()
const tableData = ref([
	{
		icon: '/src/assets/images/fy.png',
		label: '益丰',
		url: 'api.ephone.ai',
		href: 'https://api.ephone.ai',
		isCheck: false,
		value: 'lumaYiFeng',
	},
	{
		icon: '/src/assets/images/nb.png',
		label: 'GPTNB',
		url: 'api.gptnb.ai',
		href: 'https://api.gptnb.ai',
		isCheck: false,
		value: 'lumaGPTNB',
	},
	{
		icon: '/src/assets/images/blt.png',
		label: '柏拉图次元',
		url: 'api.bltcy.ai',
		href: 'https://api.bltcy.ai/ ',
		isCheck: false,
		value: 'lumaBlt',
	},
	{
		icon: '/src/assets/images/rocket.png',
		label: '自定义API平台',
		url: '',
		href: '',
		isCheck: false,
		value: 'lumaOther',
	},
])
const runwayTableData = ref([
	{
		icon: '/src/assets/images/fy.png',
		label: '益丰',
		url: 'api.ephone.ai',
		href: 'https://api.ephone.ai',
		isCheck: false,
		value: 'runway_yifeng',
	},
	{
		icon: '/src/assets/images/nb.png',
		label: 'GPTNB',
		url: 'api.gptnb.ai',
		href: 'https://api.gptnb.ai',
		isCheck: false,
		value: 'runway_gptnb',
	},
	{
		icon: '/src/assets/images/blt.png',
		label: '柏拉图次元',
		url: 'api.bltcy.ai',
		href: 'https://api.bltcy.ai/ ',
		isCheck: false,
		value: 'runway_blt',
	},
	{
		icon: '/src/assets/images/rocket.png',
		label: '自定义API平台',
		url: '',
		href: '',
		isCheck: false,
		value: 'runway_other',
	},
])
const selfLumaUrl = ref('')
const selfRunwayUrl = ref('')
async function queryAllconfig() {
	const res = await apiConfig.queryConfig({
		keys: Object.keys(formInline),
	})
	Object.assign(formInline, res.data)
	selfLumaUrl.value = formInline.lumaUrl
	selfRunwayUrl.value = formInline.lumaRunwayModelUrl
	tableData.value.forEach((item) => {
		item.isCheck = item.value == formInline.lumaPlatform
	})
	runwayTableData.value.forEach((item) => {
		item.isCheck = item.value == formInline.runwayPlatform
	})
}

function handlerUpdateConfig() {
	formRef.value?.validate(async (valid) => {
		if (valid) {
			try {
				await apiConfig.setConfig({ settings: fotmatSetting(formInline) })
				ElMessage.success('变更配置信息成功')
			} catch (error) {}
			queryAllconfig()
		} else {
			ElMessage.error('请填写完整信息')
		}
	})
}

function fotmatSetting(settings: any) {
	return Object.keys(settings).map((key) => {
		return {
			configKey: key,
			configVal: settings[key],
		}
	})
}

onMounted(() => {
	queryAllconfig()
})
const disabled = ref(false)
const runwayDisabled = ref(false)
const noShowInput: lumaPlatform[] = ['lumaGPTNB', 'lumaYiFeng']
watchEffect(() => {
	if (formInline.lumaPlatform == 'lumaYiFeng') {
		formInline.lumaUrl = 'https://api.ephone.ai'
		disabled.value = false
	} else if (formInline.lumaPlatform == 'lumaGPTNB') {
		formInline.lumaUrl = 'https://api.gptnb.ai'
		disabled.value = true
	} else if (formInline.lumaPlatform == 'lumaBlt') {
		formInline.lumaUrl = 'https://api.bltcy.ai/'
		disabled.value = true
	} else {
		// formInline.lumaUrl = ''
	}

	if (formInline.runwayPlatform == 'runway_yifeng') {
		formInline.lumaRunwayModelUrl = 'https://api.ephone.ai'
		runwayDisabled.value = false
	} else if (formInline.runwayPlatform == 'runway_gptnb') {
		formInline.lumaRunwayModelUrl = 'https://api.gptnb.ai'
		runwayDisabled.value = true
	} else if (formInline.runwayPlatform == 'runway_blt') {
		formInline.lumaRunwayModelUrl = 'https://api.bltcy.ai/'
		runwayDisabled.value = true
	} else {
		// formInline.lumaRunwayModelUrl = ''
	}
})

const openHref = (url: string) => {
	window.open(url)
}

const handleStatus = (isCheck: boolean, val: lumaPlatform) => {
	if (isCheck) {
		formInline.lumaPlatform = val
		tableData.value.forEach((item) => {
			if (item.value == val) item.isCheck = true
			else {
				item.isCheck = false
			}
		})
	}
}
const runwayHandleStatus = (isCheck: boolean, val: string) => {
	if (isCheck) {
		formInline.runwayPlatform = val
		runwayTableData.value.forEach((item) => {
			if (item.value == val) item.isCheck = true
			else {
				item.isCheck = false
			}
		})
	}
}
</script>

<template>
	<div class="">
		<el-card>
			<template #header>
				<div class="flex justify-between">
					<b>视频设置</b>
					<el-button
						class="button"
						text
						@click="handlerUpdateConfig">
						保存设置
					</el-button>
				</div>
			</template>
			<el-form
				ref="formRef"
				:rules="rules"
				:model="formInline"
				label-width="150px"
				label-position="top">
				<el-form-item label="扣除积分类型">
					<WishIntegral v-model:model="formInline.all_video_integral_type" />
				</el-form-item>
				<el-col
					:xs="24"
					:md="20"
					:lg="15"
					:xl="12">
					<el-collapse>
						<el-collapse-item name="1">
							<template #title>
								<div class="flex space-x-1 items-center">
									<span>luma配置</span>
								</div>
							</template>
							<el-form-item
								label="状态"
								label-width="150">
								<el-switch
									v-model="formInline.lumaStatus"
									:active-value="'1'"
									:inactive-value="'0'">
								</el-switch>
							</el-form-item>
							<el-form-item
								label="生成视频对接平台"
								prop="lumaUrl"
								label-width="150">
								<el-table
									:data="tableData"
									border
									stripe
									style="width: 100%; display: none">
									<el-table-column label="中转平台">
										<template #default="{ row }">
											<div class="flex items-center space-x-1">
												<el-image
													style="width: 13px; height: 13px; margin-right: 5px"
													:src="row.icon"
													fit="cover" />
												{{ row.label }}
											</div>
										</template>
									</el-table-column>
									<el-table-column label="官网链接">
										<template #default="{ row }">
											<a
												v-if="row.href"
												:href="row.href"
												target="_blank"
												class="text-blue-500"
												>{{ row.url }}<el-icon><Link /></el-icon
											></a>
											<div v-else>
												链接
												<el-input
													class="!w-[200px]"
													:disabled="disabled"
													v-model="formInline.lumaUrl"
													placeholder="请输入"
													clearable />
											</div>
										</template>
									</el-table-column>
									<el-table-column label="操作">
										<template #default="{ row }">
											<el-switch
												@change="handleStatus(row.isCheck, row.value)"
												v-model="row.isCheck">
											</el-switch>
										</template>
									</el-table-column>
								</el-table>
								<div class="flex-col flex">
									<el-radio-group v-model="formInline.lumaPlatform">
										<!-- <el-radio :value="'lumaGo'">luma自建Go平台</el-radio> -->
										<!-- <el-radio :value="'lumaYiFeng'">
											<div class="flex items-center space-x-1">
												<span>益丰</span>
												<IconifyIcon
													@click="openHref(`https://api.ephone.ai`)"
													icon="twemoji:flying-saucer" />
											</div>
										</el-radio>
										<el-radio :value="'lumaGPTNB'">
											<div class="flex items-center space-x-1">
												<span>GPTNB</span>
												<IconifyIcon
													@click="openHref(`https://api.gptnb.ai`)"
													icon="twemoji:flying-saucer" /></div
										></el-radio>
										<el-radio :value="'lumaBlt'">
											<div class="flex items-center space-x-1">
												<span>柏拉图</span>
												<IconifyIcon
													@click="openHref(`https://api.bltcy.ai`)"
													icon="twemoji:flying-saucer" /></div
										></el-radio> -->
										<el-radio :value="'lumaOther'">聚好用API平台</el-radio>
									</el-radio-group>
									<div class="flex flex-col">
										<span class="text-gray-400 text-[12px]"
											>对接不同的平台获取数据的方式也不一样,如平台与api地址不匹配
											会出现错误!推荐使用官方推荐第三方平台!
											<br />
											<strong
												>逆向平台无法使用续写功能,只有第三方中转平台才能使用续写功能!</strong
											>
										</span>
									</div>
								</div>
							</el-form-item>
							<!-- v-if="!noShowInput.includes(formInline.lumaPlatform)" -->
							<el-form-item
								label="luma视频api接口地址"
								prop="lumaUrl"
								label-width="150"
								v-if="formInline.lumaPlatform == 'lumaOther'">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.lumaUrl"
										placeholder="请输入"
										clearable />
									<span class="text-gray-400 text-[12px]"
										>对接luma视频api接口 示例: https://xxxxxxxxxxxx.com
									</span>
								</div>
							</el-form-item>
							<el-form-item
								v-if="formInline.lumaPlatform != 'lumaGo'"
								label="luma视频api接口Token"
								prop="lumaToken"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[550px]"
										v-model="formInline.lumaToken"
										placeholder="请输入"
										clearable />
									<span class="text-gray-400 text-[12px]"
										>请填入选中渠道平台提供的Token，若请求授权标识含有Bearer等前缀请务必一并组装填入</span
									>
								</div>
							</el-form-item>
							<el-form-item
								label="luma消费艺术积分"
								prop="lumaPrice"
								label-width="150">
								<div class="flex flex-col">
									<ConfigNumberInput
										v-model="formInline.lumaPrice"
										placeholder="请输入"
										clearable
										controls-position="right" />
									<span class="text-gray-400 text-[12px]"
										>luma每次生成消费艺术积分.</span
									>
								</div>
							</el-form-item>
						</el-collapse-item>
						<el-collapse-item name="2">
							<el-form-item
								label="状态"
								label-width="150">
								<el-switch
									v-model="formInline.lumaBigModelStatus"
									:active-value="'1'"
									:inactive-value="'0'">
								</el-switch>
							</el-form-item>
							<template #title>
								<div class="flex space-x-1 items-center">
									<span>智谱配置</span>
									<!-- <IconifyIcon

										@click="openHref(`https://open.bigmodel.cn`)"
										icon="twemoji:flying-saucer" /> -->
								</div>
							</template>
							<el-form-item
								label="Url"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.lumaBigModelUrl"
										placeholder="请输入"
										clearable />
								</div>
							</el-form-item>
							<el-form-item
								label="Token"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.lumaBigModelToken"
										placeholder="请输入"
										clearable />
									<span class="text-gray-400 text-[12px]"
										>请填入选中渠道平台提供的Token，若请求授权标识含有Bearer等前缀请务必一并组装填入</span
									>
								</div>
							</el-form-item>
							<el-form-item
								label="消费艺术积分"
								label-width="150">
								<div class="flex flex-col">
									<ConfigNumberInput
										v-model="formInline.lumaBigModelPrice"
										placeholder="请输入"
										clearable
										controls-position="right" />
									<span class="text-gray-400 text-[12px]"
										>每次生成消费艺术积分.</span
									>
								</div>
							</el-form-item>
						</el-collapse-item>
						<el-collapse-item name="3">
							<el-form-item
								label="状态"
								label-width="150">
								<el-switch
									v-model="formInline.lumaRunwayModelStatus"
									:active-value="'1'"
									:inactive-value="'0'">
								</el-switch>
							</el-form-item>
							<el-form-item
								label="生成视频对接平台"
								prop="lumaUrl"
								label-width="150">
								<el-table
									:data="runwayTableData"
									border
									stripe
									style="width: 100%; display: none">
									<el-table-column label="中转平台">
										<template #default="{ row }">
											<div class="flex items-center space-x-1">
												<el-image
													style="width: 13px; height: 13px; margin-right: 5px"
													:src="row.icon"
													fit="cover"></el-image>
												{{ row.label }}
											</div>
										</template>
									</el-table-column>
									<el-table-column label="官网链接">
										<template #default="{ row }">
											<a
												v-if="row.href"
												:href="row.href"
												target="_blank"
												class="text-blue-500"
												>{{ row.url }}<el-icon><Link /></el-icon
											></a>
											<div v-else>
												链接
												<el-input
													class="!w-[200px]"
													:disabled="runwayDisabled"
													v-model="formInline.lumaRunwayModelUrl"
													placeholder="请输入"
													clearable />
											</div>
										</template>
									</el-table-column>
									<el-table-column label="操作">
										<template #default="{ row }">
											<el-switch
												@change="runwayHandleStatus(row.isCheck, row.value)"
												v-model="row.isCheck">
											</el-switch>
										</template>
									</el-table-column>
								</el-table>
								<div class="flex flex-col">
									<el-radio-group v-model="formInline.runwayPlatform">
										<!-- <el-radio :value="'lumaGo'">luma自建Go平台</el-radio> -->
										<!-- <el-radio :value="'runway_yifeng'">
											<div class="flex items-center space-x-1">
												<span>益丰</span>
												<IconifyIcon
													@click="openHref(`https://api.ephone.ai`)"
													icon="twemoji:flying-saucer" />
											</div>
										</el-radio>
										<el-radio :value="'runway_gptnb'">
											<div class="flex items-center space-x-1">
												<span>GPTNB</span>
												<IconifyIcon
													@click="openHref(`https://api.gptnb.ai`)"
													icon="twemoji:flying-saucer" /></div
										></el-radio>
										<el-radio :value="'runway_blt'">
											<div class="flex items-center space-x-1">
												<span>柏拉图</span>
												<IconifyIcon
													@click="openHref(`https://api.bltcy.ai`)"
													icon="twemoji:flying-saucer" /></div
										></el-radio> -->
										<el-radio :value="'runway_other'"
											>聚好用API平台</el-radio
										>
									</el-radio-group>
									<div class="flex flex-col">
										<span class="text-gray-400 text-[12px]"
											>对接不同的平台获取数据的方式也不一样,如平台与api地址不匹配
											会出现错误!推荐使用官方推荐第三方平台!
											<br />
											<strong
												>逆向平台无法使用续写功能,只有第三方中转平台才能使用续写功能!</strong
											>
										</span>
									</div>
								</div>
							</el-form-item>
							<template #title>
								<div class="flex space-x-1 items-center">
									<span>Runway配置</span>
									<!-- <IconifyIcon
										@click="openHref(`https://api.gptnb.ai/`)"
										icon="twemoji:flying-saucer" /> -->
								</div>
							</template>
							<el-form-item
								v-if="formInline.runwayPlatform === 'runway_other'"
								label="Url"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.lumaRunwayModelUrl"
										placeholder="请输入"
										clearable />
								</div>
							</el-form-item>
							<el-form-item
								label="Token"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.lumaRunwayModelToken"
										placeholder="请输入"
										clearable />
									<span class="text-gray-400 text-[12px]"
										>请填入选中渠道平台提供的Token，若请求授权标识含有Bearer等前缀请务必一并组装填入</span
									>
								</div>
							</el-form-item>
							<el-form-item
								label="消费艺术积分(5秒)"
								label-width="150">
								<div class="flex flex-col">
									<ConfigNumberInput
										v-model="formInline.lumaRunwayModelPrice5"
										placeholder="请输入"
										clearable
										controls-position="right" />
									<span class="text-gray-400 text-[12px]"
										>每次生成一次5秒视频消费艺术积分.</span
									>
								</div>
							</el-form-item>
							<el-form-item
								label="消费艺术积分(10秒)"
								label-width="150">
								<div class="flex flex-col">
									<ConfigNumberInput
										v-model="formInline.lumaRunwayModelPrice10"
										placeholder="请输入"
										clearable
										controls-position="right" />
									<span class="text-gray-400 text-[12px]"
										>每次生成一次10秒视频消费艺术积分.</span
									>
								</div>
							</el-form-item>
						</el-collapse-item>
						<el-collapse-item name="4">
						<template #title>
							<div class="flex space-x-1 items-center">
								<span>Pika配置</span>
							</div>
						</template>
						<el-form-item label="状态" label-width="150">
							<el-switch
								v-model="formInline.lumaPikaModelStatus"
								:active-value="'1'"
								:inactive-value="'0'">
							</el-switch>
						</el-form-item>
						<el-form-item label="生成视频对接平台" prop="lumaPikaModelUrl" label-width="150">
							<div class="flex flex-col">
								<el-input
									class="!w-[300px]"
									v-model="formInline.lumaPikaModelUrl"
									placeholder="请输入"
									clearable />
							</div>
						</el-form-item>
						<el-form-item label="Token" label-width="150">
							<div class="flex flex-col">
								<el-input
									class="!w-[300px]"
									v-model="formInline.lumaPikaModelToken"
									placeholder="请输入"
									clearable />
							</div>
						</el-form-item>
						<el-form-item label="消费艺术积分" label-width="150">
							<div class="flex flex-col">
								<ConfigNumberInput
									v-model="formInline.lumaPikaModelPrice"
									placeholder="请输入"
									clearable
									controls-position="right" />
							</div>
						</el-form-item>
					</el-collapse-item>

						<el-collapse-item name="5">
							<template #title>
								<div class="flex space-x-1 items-center">
									<p class="flex space-x-1 items-center">
										可灵配置
									</p>
								</div>
							</template>
							<el-form-item
								label="状态"
								label-width="150">
								<el-switch
									v-model="formInline.kelingStatus"
									:active-value="'1'"
									:inactive-value="'0'">
								</el-switch>
							</el-form-item>
							<el-form-item label="聚好用API" label-width="150">
								<div class="flex flex-col">
								<el-input
									class="!w-[300px]"
									v-model="formInline.kelingUrl"
									placeholder="请输入"
									clearable
								/>
								</div>
							</el-form-item>
							<el-form-item
								label="Token"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.kelingToken"
										placeholder="请输入"
										clearable />
									<span class="text-gray-400 text-[12px]"
										>请填入选中渠道平台提供的Token，若请求授权标识含有Bearer等前缀请务必一并组装填入</span
									>
								</div>
							</el-form-item>
                          <div class="flex flex-col space-y-2">
                            <div class="flex items-center space-x-4">
                              <span class="w-[140px] text-gray-500">v2.5 Turbo</span>
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV25TurboStdPrice5" placeholder="STD 5s" clearable />
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV25TurboStdPrice10" placeholder="STD 10s" clearable />
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV25TurboProPrice5" placeholder="PRO 5s" clearable />
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV25TurboProPrice10" placeholder="PRO 10s" clearable />
                            </div>
                            <div class="flex items-center space-x-4">
                              <span class="w-[140px] text-gray-500">v2.1</span>
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV21StdPrice5" placeholder="STD 5s" clearable />
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV21StdPrice10" placeholder="STD 10s" clearable />
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV21ProPrice5" placeholder="PRO 5s" clearable />
                              <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV21ProPrice10" placeholder="PRO 10s" clearable />
                            </div>
                          <div class="flex items-center space-x-4">
                            <span class="w-[140px] text-gray-500">v1.6</span>
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV16StdPrice5" placeholder="STD 5s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV16StdPrice10" placeholder="STD 10s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV16ProPrice5" placeholder="PRO 5s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV16ProPrice10" placeholder="PRO 10s" clearable />
                          </div>
                          <div class="flex items-center space-x-4">
                            <span class="w-[140px] text-gray-500">v2.6</span>
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV26StdPrice5" placeholder="STD 5s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV26StdPrice10" placeholder="STD 10s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV26ProPrice5" placeholder="PRO 5s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingV26ProPrice10" placeholder="PRO 10s" clearable />
                          </div>
                          <div class="flex items-center space-x-4">
                            <span class="w-[140px] text-gray-500">O1</span>
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingO1StdPrice5" placeholder="STD 5s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingO1StdPrice10" placeholder="STD 10s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingO1ProPrice5" placeholder="PRO 5s" clearable />
                            <el-input type="number" class="!w-[160px]" v-model="formInline.kelingO1ProPrice10" placeholder="PRO 10s" clearable />
                          </div>
                        </div>
                          <el-form-item label="v2.5 Turbo STD（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV25TurboStdPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.5 Turbo STD（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV25TurboStdPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.5 Turbo PRO（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV25TurboProPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.5 Turbo PRO（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV25TurboProPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.1 STD（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV21StdPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.1 STD（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV21StdPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.1 PRO（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV21ProPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.1 PRO（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV21ProPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v1.6 STD（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV16StdPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v1.6 STD（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV16StdPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v1.6 PRO（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV16ProPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v1.6 PRO（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV16ProPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.6 STD（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV26StdPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.6 STD（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV26StdPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.6 PRO（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV26ProPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="v2.6 PRO（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingV26ProPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="O1 STD（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingO1StdPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="O1 STD（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingO1StdPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="O1 PRO（5s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingO1ProPrice5" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
                          <el-form-item label="O1 PRO（10s）" label-width="150">
                            <div class="flex flex-col">
                              <el-input type="number" class="!w-[300px]" v-model="formInline.kelingO1ProPrice10" placeholder="请输入" clearable />
                            </div>
                          </el-form-item>
							<!-- <el-form-item
								label="5秒消费金额"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.kelingPrice5"
										placeholder="请输入"
										clearable />
								</div>
							</el-form-item>
							<el-form-item
								label="10秒消费金额"
								label-width="150">
								<div class="flex flex-col">
									<el-input
										class="!w-[300px]"
										v-model="formInline.kelingPrice10"
										placeholder="请输入"
										clearable />
								</div>
							</el-form-item> -->
						</el-collapse-item>
        <el-collapse-item name="6">
							<template #title>
								<div class="flex space-x-1 items-center">
									<span>Sora2配置</span>
								</div>
							</template>
							<el-form-item label="状态" label-width="150">
								<el-switch v-model="formInline.sora2Status" :active-value="'1'" :inactive-value="'0'"></el-switch>
							</el-form-item>
							<el-form-item label="生成视频对接平台" prop="sora2Url" label-width="150">
								<div class="flex flex-col">
									<el-input class="!w-[300px]" v-model="formInline.sora2Url" placeholder="请输入" clearable />
									<span class="text-gray-400 text-[12px]">示例: https://api.302.ai 或 https://xxxxxxxxxxxx.com</span>
								</div>
							</el-form-item>
							<el-form-item label="Token" label-width="150">
								<div class="flex flex-col">
									<el-input class="!w-[300px]" v-model="formInline.sora2Token" placeholder="请输入" clearable />
									<span class="text-gray-400 text-[12px]">Authorization: Bearer {Token}</span>
								</div>
							</el-form-item>
							<el-form-item label="消费艺术积分" label-width="150">
								<div class="flex flex-col">
									<ConfigNumberInput v-model="formInline.sora2Price" placeholder="请输入" clearable controls-position="right" />
								</div>
							</el-form-item>
        </el-collapse-item>
        <el-collapse-item name="grok">
          <template #title><div class="flex space-x-1 items-center"><span>Grok视频配置</span></div></template>
          <el-form-item label="状态" label-width="150"><el-switch v-model="formInline.grokStatus" :active-value="'1'" :inactive-value="'0'" /></el-form-item>
          <el-form-item label="Url" label-width="150">
            <div class="flex flex-col"><el-input class="!w-[300px]" v-model="formInline.grokUrl" clearable /><span class="text-gray-400 text-[12px]">平台默认地址</span></div>
          </el-form-item>
          <el-form-item label="Token" label-width="150"><el-input class="!w-[300px]" v-model="formInline.grokToken" clearable /></el-form-item>
          <el-form-item label="6秒消费艺术积分" label-width="150"><ConfigNumberInput v-model="formInline.grokPrice6" controls-position="right" /></el-form-item>
          <el-form-item label="10秒消费艺术积分" label-width="150"><ConfigNumberInput v-model="formInline.grokPrice10" controls-position="right" /></el-form-item>
        </el-collapse-item>
        <el-collapse-item name="9">
          <template #title>
            <div class="flex space-x-1 items-center">
              <span>Wan配置</span>
            </div>
          </template>
          <el-form-item label="状态" label-width="150">
            <el-switch v-model="formInline.wanStatus" :active-value="'1'" :inactive-value="'0'"></el-switch>
          </el-form-item>
          <el-form-item label="Url" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.wanUrl" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <el-form-item label="Token" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.wanToken" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <div class="grid grid-cols-2 gap-2">
            <el-form-item label="Wan2.2（5s/480P）" label-width="150"><ConfigNumberInput v-model="formInline.wan22Price_5_480P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.2（5s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan22Price_5_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.2（5s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan22Price_5_1080P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.2（10s/480P）" label-width="150"><ConfigNumberInput v-model="formInline.wan22Price_10_480P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.2（10s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan22Price_10_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.2（10s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan22Price_10_1080P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.5（5s/480P）" label-width="150"><ConfigNumberInput v-model="formInline.wan25Price_5_480P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.5（5s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan25Price_5_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.5（5s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan25Price_5_1080P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.5（10s/480P）" label-width="150"><ConfigNumberInput v-model="formInline.wan25Price_10_480P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.5（10s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan25Price_10_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.5（10s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan25Price_10_1080P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.6（5s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan26Price_5_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.6（5s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan26Price_5_1080P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.6（10s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan26Price_10_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.6（10s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan26Price_10_1080P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.6（15s/720P）" label-width="150"><ConfigNumberInput v-model="formInline.wan26Price_15_720P" controls-position="right"/></el-form-item>
            <el-form-item label="Wan2.6（15s/1080P）" label-width="150"><ConfigNumberInput v-model="formInline.wan26Price_15_1080P" controls-position="right"/></el-form-item>
          </div>
          <el-divider content-position="left">Wan2.7 按次计费参数</el-divider>
          <div class="grid grid-cols-2 gap-2">
            <el-form-item label="2.7 基础算力（1080P/2s）" label-width="180"><ConfigNumberInput v-model="formInline.wan27Base1080P" controls-position="right" :min="0" placeholder="默认20"/></el-form-item>
            <el-form-item label="2.7 每秒步长（1080P）" label-width="180"><ConfigNumberInput v-model="formInline.wan27Step1080P" controls-position="right" :min="0" placeholder="默认10"/></el-form-item>
            <el-form-item label="2.7 基础算力（720P/2s）" label-width="180"><ConfigNumberInput v-model="formInline.wan27Base720P" controls-position="right" :min="0" placeholder="默认12"/></el-form-item>
            <el-form-item label="2.7 每秒步长（720P）" label-width="180"><ConfigNumberInput v-model="formInline.wan27Step720P" controls-position="right" :min="0" placeholder="默认6"/></el-form-item>
          </div>
          <el-divider content-position="left">HappyHorse 1.0 按秒计费参数</el-divider>
          <div class="grid grid-cols-2 gap-2">
            <el-form-item label="HH 每秒算力（720P）" label-width="180"><ConfigNumberInput v-model="formInline.happyhorseRate720P" controls-position="right" :min="1" placeholder="默认9"/></el-form-item>
            <el-form-item label="HH 每秒算力（1080P）" label-width="180"><ConfigNumberInput v-model="formInline.happyhorseRate1080P" controls-position="right" :min="1" placeholder="默认16"/></el-form-item>
          </div>
        </el-collapse-item>
        <el-collapse-item name="8">
          <template #title>
            <div class="flex space-x-1 items-center">
              <span>Seedance配置</span>
            </div>
          </template>
          <el-form-item label="状态" label-width="150">
            <el-switch v-model="formInline.seedanceStatus" :active-value="'1'" :inactive-value="'0'"></el-switch>
          </el-form-item>
          <el-form-item label="Url" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.seedanceUrl" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <el-form-item label="Token" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.seedanceToken" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <el-form-item label="Lite价格（5s/480p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceLitePrice_5_480p" controls-position="right"/></el-form-item>
          <el-form-item label="Lite价格（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceLitePrice_5_720p" controls-position="right"/></el-form-item>
          <el-form-item label="Lite价格（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceLitePrice_5_1080p" controls-position="right"/></el-form-item>
          <el-form-item label="Lite价格（10s/480p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceLitePrice_10_480p" controls-position="right"/></el-form-item>
          <el-form-item label="Lite价格（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceLitePrice_10_720p" controls-position="right"/></el-form-item>
          <el-form-item label="Lite价格（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceLitePrice_10_1080p" controls-position="right"/></el-form-item>
          <el-form-item label="Pro价格（5s/480p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceProPrice_5_480p" controls-position="right"/></el-form-item>
          <el-form-item label="Pro价格（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceProPrice_5_720p" controls-position="right"/></el-form-item>
          <el-form-item label="Pro价格（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceProPrice_5_1080p" controls-position="right"/></el-form-item>
          <el-form-item label="Pro价格（10s/480p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceProPrice_10_480p" controls-position="right"/></el-form-item>
          <el-form-item label="Pro价格（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceProPrice_10_720p" controls-position="right"/></el-form-item>
          <el-form-item label="Pro价格（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.seedanceProPrice_10_1080p" controls-position="right"/></el-form-item>
          <el-form-item label="2.0价格（5s/480p）" label-width="150"><ConfigNumberInput v-model="formInline.seedance20Price_5_480p" controls-position="right"/></el-form-item>
          <el-form-item label="2.0价格（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.seedance20Price_5_720p" controls-position="right"/></el-form-item>
          <el-form-item label="2.0价格（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.seedance20Price_5_1080p" controls-position="right"/></el-form-item>
          <el-form-item label="2.0价格（10s/480p）" label-width="150"><ConfigNumberInput v-model="formInline.seedance20Price_10_480p" controls-position="right"/></el-form-item>
          <el-form-item label="2.0价格（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.seedance20Price_10_720p" controls-position="right"/></el-form-item>
          <el-form-item label="2.0价格（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.seedance20Price_10_1080p" controls-position="right"/></el-form-item>
          <el-divider content-position="left">Token 计费参数</el-divider>
          <el-form-item label="Token基准（Token/算力）" label-width="180"><ConfigNumberInput v-model="formInline.seedance20TokenBase" controls-position="right" :min="1" placeholder="默认2000"/></el-form-item>
          <el-form-item label="浮动比率（%）" label-width="180"><ConfigNumberInput v-model="formInline.seedance20FloatingRatio" controls-position="right" :min="0" :max="100" placeholder="默认0，涨价10%填10"/></el-form-item>
        </el-collapse-item>
        <el-collapse-item name="7">
          <template #title>
            <div class="flex space-x-1 items-center">
              <span>Veo配置</span>
            </div>
          </template>
          <el-form-item label="状态" label-width="150">
            <el-switch v-model="formInline.veoStatus" :active-value="'1'" :inactive-value="'0'"></el-switch>
          </el-form-item>
          <el-form-item label="生成视频对接平台" prop="veoUrl" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.veoUrl" placeholder="请输入" clearable />
              <span class="text-gray-400 text-[12px]">示例: https://xxxxxxxxxxxx.com</span>
            </div>
          </el-form-item>
          <el-form-item label="Token" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.veoToken" placeholder="请输入" clearable />
              <span class="text-gray-400 text-[12px]">Authorization: Bearer {Token}</span>
            </div>
          </el-form-item>
          <el-form-item label="消费艺术积分（veo3.1）" label-width="150">
            <div class="flex flex-col">
              <ConfigNumberInput v-model="formInline.veo31Price" placeholder="请输入" clearable controls-position="right" />
            </div>
          </el-form-item>
          <el-form-item label="消费艺术积分（veo3.1-pro）" label-width="150">
            <div class="flex flex-col">
              <ConfigNumberInput v-model="formInline.veo31ProPrice" placeholder="请输入" clearable controls-position="right" />
            </div>
          </el-form-item>
          <el-form-item label="消费艺术积分（veo3.1-components）" label-width="150">
            <div class="flex flex-col">
              <ConfigNumberInput v-model="formInline.veo31ComponentsPrice" placeholder="请输入" clearable controls-position="right" />
            </div>
          </el-form-item>
        </el-collapse-item>
        <el-collapse-item name="10">
          <template #title>
            <div class="flex space-x-1 items-center">
              <span>Vidu配置</span>
            </div>
          </template>
          <el-form-item label="状态" label-width="150">
            <el-switch v-model="formInline.viduStatus" :active-value="'1'" :inactive-value="'0'"></el-switch>
          </el-form-item>
          <el-form-item label="Url" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.viduUrl" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <el-form-item label="Token" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.viduToken" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <div class="grid grid-cols-2 gap-2">
            <el-form-item label="Q2（5s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2Price_5_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2Price_5_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2Price_5_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2（10s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2Price_10_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2Price_10_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2Price_10_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Pro（5s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2ProPrice_5_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Pro（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2ProPrice_5_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Pro（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2ProPrice_5_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Pro（10s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2ProPrice_10_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Pro（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2ProPrice_10_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Pro（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2ProPrice_10_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Turbo（5s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2TurboPrice_5_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Turbo（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2TurboPrice_5_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Turbo（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2TurboPrice_5_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Turbo（10s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2TurboPrice_10_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Turbo（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2TurboPrice_10_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q2 Turbo（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ2TurboPrice_10_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Pro（5s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3ProPrice_5_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Pro（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3ProPrice_5_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Pro（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3ProPrice_5_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Pro（10s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3ProPrice_10_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Pro（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3ProPrice_10_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Pro（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3ProPrice_10_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Turbo（5s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3TurboPrice_5_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Turbo（5s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3TurboPrice_5_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Turbo（5s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3TurboPrice_5_1080p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Turbo（10s/540p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3TurboPrice_10_540p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Turbo（10s/720p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3TurboPrice_10_720p" controls-position="right"/></el-form-item>
            <el-form-item label="Q3 Turbo（10s/1080p）" label-width="150"><ConfigNumberInput v-model="formInline.viduQ3TurboPrice_10_1080p" controls-position="right"/></el-form-item>
          </div>
        </el-collapse-item>
        <el-collapse-item name="11">
          <template #title>
            <div class="flex space-x-1 items-center">
              <span>MiniMax配置</span>
            </div>
          </template>
          <el-form-item label="状态" label-width="150">
            <el-switch v-model="formInline.minimaxStatus" :active-value="'1'" :inactive-value="'0'"></el-switch>
          </el-form-item>
          <el-form-item label="Url" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.minimaxUrl" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <el-form-item label="Token" label-width="150">
            <div class="flex flex-col">
              <el-input class="!w-[300px]" v-model="formInline.minimaxToken" placeholder="请输入" clearable />
            </div>
          </el-form-item>
          <div class="grid grid-cols-2 gap-2">
            <el-form-item label="Hailuo-2.3 (6s/768P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23Price768P6" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3 (6s/1080P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23Price1080P6" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3 (10s/768P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23Price768P10" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3 (10s/1080P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23Price1080P10" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3-Fast (6s/768P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23FastPrice768P6" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3-Fast (6s/1080P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23FastPrice1080P6" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3-Fast (10s/768P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23FastPrice768P10" controls-position="right"/></el-form-item>
            <el-form-item label="Hailuo-2.3-Fast (10s/1080P)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxHailuo23FastPrice1080P10" controls-position="right"/></el-form-item>
            <el-form-item label="S2V-01 (固定价格)" label-width="150"><ConfigNumberInput v-model="formInline.minimaxS2V01Price" controls-position="right"/></el-form-item>
          </div>
        </el-collapse-item>
					</el-collapse>

					<el-form-item
						label="luma公告"
						prop="lumaNotice"
						label-width="150">
						<div class="flex flex-col">
							<wish-editor v-model:html="formInline.lumaNotice" />
						</div>
					</el-form-item>
				</el-col>
			</el-form>
		</el-card>
	</div>
</template>
<style scoped>
code {
	background-color: (#fff);
	color: #fb4787;
	font-size: 0.775em;
	padding: 3px 6px;
	border-radius: 4px;
	margin: 1px 2px;
	box-shadow: 0 1px 2px rgba(0, 0, 0, 0.224);
}
</style>
	wanStatus: string
	wanUrl: string
	wanToken: string
	wan22Price_5_480P: string
	wan22Price_5_720P: string
	wan22Price_5_1080P: string
	wan22Price_10_480P: string
	wan22Price_10_720P: string
	wan22Price_10_1080P: string
	wan25Price_5_480P: string
	wan25Price_5_720P: string
	wan25Price_5_1080P: string
	wan25Price_10_480P: string
	wan25Price_10_720P: string
	wan25Price_10_1080P: string
	wan26Price_5_720P: string
	wan26Price_5_1080P: string
	wan26Price_10_720P: string
	wan26Price_10_1080P: string
	wan26Price_15_720P: string
	wan26Price_15_1080P: string
	wan27Base1080P: string
	wan27Step1080P: string
	wan27Base720P: string
	wan27Step720P: string
