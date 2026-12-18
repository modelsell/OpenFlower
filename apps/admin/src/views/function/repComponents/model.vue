<script setup lang="ts">
import { ElMessage, type FormInstance } from 'element-plus'
import apiConfig from '@/api/modules/config'

const formRef = ref<FormInstance>()

const imageConfig = reactive<{
	replicate_ecommerce_state: string
	replicate_ecommerce_price: number
	replicate_realisticoutpainter_state: string
	replicate_realisticoutpainter_price: number
	replicate_realistic_state: string
	replicate_realistic_price: number
}>({
	replicate_ecommerce_state: '0',
	replicate_ecommerce_price: 0,
	replicate_realisticoutpainter_state: '0',
	replicate_realisticoutpainter_price: 0,
	replicate_realistic_state: '0',
	replicate_realistic_price: 0,
})

const queryAllconfig = async () => {
	const res = await apiConfig.queryConfig({
		keys: Object.keys(imageConfig),
	})
	Object.assign(imageConfig, res.data)
}

const fotmatSetting = (settings: any) => {
	return Object.keys(settings).map((key) => {
		return {
			configKey: key,
			configVal: settings[key],
		}
	})
}

function updateConfig() {
	formRef.value?.validate(async (valid) => {
		if (valid) {
			try {
				await apiConfig.setConfig({ settings: fotmatSetting(imageConfig) })
				ElMessage.success('变更配置信息成功')
			} catch (error) {}
			queryAllconfig()
		} else {
			ElMessage.error('请填写完整信息')
		}
	})
}

onMounted(() => {
	queryAllconfig()
})

watchEffect(() => {
	console.log('aiImageConfig')
})
</script>

<template>
	<el-card>
		<template #header>
			<div class="flex justify-end">
				<el-button
					class="button"
					text
					@click="updateConfig">
					保存设置
				</el-button>
			</div>
		</template>
		<el-form
			ref="formRef"
			:model="imageConfig"
			label-width="150px"
			label-position="top">
			<el-collapse>
				<el-collapse-item name="1">
					<template #title>
						<span>虚拟试衣配置</span>
					</template>
					<el-form-item
						label="状态"
						label-width="150">
						<el-switch
							v-model="imageConfig.replicate_ecommerce_state"
							:active-value="'1'"
							:inactive-value="'0'">
						</el-switch>
					</el-form-item>
					<el-form-item
						label="消耗艺术积分"
						prop="imgFluxPrice"
						label-width="150">
						<div class="flex flex-col">
							<el-input-number
								v-model="imageConfig.replicate_ecommerce_price"
								placeholder="请输入"
								clearable
								controls-position="right"
								:min="0" />
							<!-- <span class="text-gray-400">每次生成消费积分.</span> -->
						</div>
					</el-form-item>
				</el-collapse-item>
				<el-collapse-item name="2">
					<template #title>
						<span>图像扩展配置</span>
					</template>
					<el-form-item
						label="状态"
						label-width="150">
						<el-switch
							v-model="imageConfig.replicate_realisticoutpainter_state"
							:active-value="'1'"
							:inactive-value="'0'">
						</el-switch>
					</el-form-item>
					<el-form-item
						label="消耗艺术积分"
						prop="imgFluxPrice"
						label-width="150">
						<div class="flex flex-col">
							<el-input-number
								v-model="imageConfig.replicate_realisticoutpainter_price"
								placeholder="请输入"
								clearable
								controls-position="right"
								:min="0" />
						</div>
					</el-form-item>
				</el-collapse-item>
				<el-collapse-item name="3">
					<template #title>
						<span>背景替换配置</span>
					</template>
					<el-form-item
						label="状态"
						label-width="150">
						<el-switch
							v-model="imageConfig.replicate_realistic_state"
							:active-value="'1'"
							:inactive-value="'0'">
						</el-switch>
					</el-form-item>
					<el-form-item
						label="消耗艺术积分"
						prop="imgFluxPrice"
						label-width="150">
						<div class="flex flex-col">
							<el-input-number
								v-model="imageConfig.replicate_realistic_price"
								placeholder="请输入"
								clearable
								controls-position="right"
								:min="0" />
						</div>
					</el-form-item>
				</el-collapse-item>
			</el-collapse>
		</el-form>
	</el-card>
</template>
<style scoped>
::v-deep .el-card__header {
	padding: 2px 10px;
}
</style>
