<route lang="yaml">
meta:
  title: key列表
</route>

<script lang="ts" setup>
import { onMounted, reactive } from 'vue'
import { ElMessage, type FormInstance } from 'element-plus'
import ApiMj from '@/api/modules/mj'
import ApiChat from '@/api/modules/chat'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

import { DRAW_STATUS_MAP, RECOMMEND_STATUS, WITHDRAW_STATUS_OPTIONS } from '@/constants/index'
import DrawApi from '@/api/modules/draw'

const formRef = ref<FormInstance>()
const total = ref(0)
const loading = ref(false)

const formInline = reactive({
	rec: null,
	status: null,
	page: 1,
	size: 10,
})

interface DrawImageInfo {
	url: string
	width?: number
	height?: number
}

interface DrawRecordSource {
	id: number
	status: keyof typeof DRAW_STATUS_MAP
	userId: number
	createdAt: Date
	updatedAt: Date
	rec?: number
	mode?: string
	version?: string
	fullPrompt?: string
	progress?: number
	fileInfo?: {
		cosUrl?: string
		url?: string
		imageUrl?: string
		originalUrl?: string
		width?: number
		height?: number
		images?: Array<{
			cosUrl?: string
			url?: string
			imageUrl?: string
			originalUrl?: string
			width?: number
			height?: number
		}>
	}
	imageUrls?: Array<string | { url?: string }>
	originUrl?: string
	userInfo?: {
		avatar: string
		username: string
		email: string
	}
}

interface DrawRecord extends DrawRecordSource {
	resultImages: DrawImageInfo[]
}

const tableData = ref<DrawRecord[]>([])

function parseFileInfo(value: unknown): DrawRecordSource['fileInfo'] {
	let parsed = value

	for (let attempt = 0; attempt < 2 && typeof parsed === 'string'; attempt += 1) {
		const text = parsed.trim()
		if (!text) return undefined

		try {
			parsed = JSON.parse(text)
		} catch {
			return undefined
		}
	}

	return parsed && typeof parsed === 'object'
		? (parsed as DrawRecordSource['fileInfo'])
		: undefined
}

function getDrawResultImages(row: DrawRecordSource): DrawImageInfo[] {
	const images: DrawImageInfo[] = []
	const seen = new Set<string>()

	const append = (value: unknown, width?: number, height?: number) => {
		const url =
			typeof value === 'string'
				? value.trim()
				: value && typeof value === 'object' && 'url' in value
					? String((value as { url?: unknown }).url || '').trim()
					: ''

		if (!url || seen.has(url)) return
		seen.add(url)
		images.push({ url, width, height })
	}

	row.imageUrls?.forEach((item) => append(item))
	row.fileInfo?.images?.forEach((item) => {
		append(item.cosUrl || item.url || item.imageUrl || item.originalUrl, item.width, item.height)
	})
	append(
		row.fileInfo?.cosUrl ||
			row.fileInfo?.url ||
			row.fileInfo?.imageUrl ||
			row.fileInfo?.originalUrl,
		row.fileInfo?.width,
		row.fileInfo?.height,
	)
	append(row.originUrl)

	return images
}

function getPreviewUrls(images: DrawImageInfo[]) {
	return images.map(item => item.url)
}

async function queryDrawList() {
	try {
		loading.value = true
		const res = await ApiMj.queryAdminDrawList(formInline)
		const { rows, count } = res.data
		total.value = count
		tableData.value = rows.map((item: DrawRecordSource) => {
			const fileInfo = parseFileInfo(item.fileInfo)
			const row: DrawRecordSource = { ...item, fileInfo }

			return {
				...row,
				resultImages: getDrawResultImages(row),
			}
		})
	} catch {
		tableData.value = []
	} finally {
		loading.value = false
	}
}

function handlerReset(formEl: FormInstance | undefined) {
	formEl?.resetFields()
	queryDrawList()
}

async function recommendDrawImg(id: number, rec: number) {
	activeId.value = id
	if (rec !== 1) {
		return (isShow.value = true)
	}
	const res = await ApiChat.recMjDrawImg({ id })
	ElMessage.success(res.data)
	queryDrawList()
}

async function handleDelChatLog(id: number) {
	const res = await ApiChat.delChatLog({ id })
	ElMessage.success(res.data)
	queryDrawList()
}

onMounted(async () => {
	queryDrawList()
	const res = await DrawApi.list()
	allLexiconCate.value = res.data
})
const isShow = ref(false)
const activeId = ref()
const activeCateId = ref()
const allLexiconCate = ref<Tp.LexiconCate[]>([])
async function onOk() {
	await ApiChat.recMjDrawImg({ id: activeId.value })
	await ApiChat.recommedMjDrawImg({
		id: activeId.value,
		category_id: activeCateId.value,
	})
	ElMessage.success('推荐成功')
	activeCateId.value = null
	isShow.value = false
	queryDrawList()
}
</script>

<template>
	<div>
		<el-dialog v-model="isShow" title="推荐" width="30%">
			<div class="flex items-center gap-2">
				<span>推荐分类:</span>
				<el-select v-model="activeCateId" placeholder="请选择分类" clearable filterable>
					<el-option
						v-for="item in allLexiconCate"
						:key="item.id"
						:label="item.name"
						:value="item.id"
					/>
				</el-select>
			</div>
			<template #footer>
				<span>
					<el-button @click="isShow = false">取消</el-button>
					<el-button type="primary" @click="onOk">确认</el-button>
				</span>
			</template>
		</el-dialog>

		<page-main>
			<el-form ref="formRef" :inline="true" :model="formInline">
				<el-form-item label="推荐状态" prop="rec">
					<el-select v-model="formInline.rec" placeholder="请选择推荐状态" clearable>
						<el-option
							v-for="item in RECOMMEND_STATUS"
							:key="item.value"
							:label="item.label"
							:value="item.value"
						/>
					</el-select>
				</el-form-item>
				<el-form-item label="绘制状态" prop="status">
					<el-select v-model="formInline.status" placeholder="请选择绘制状态" clearable>
						<el-option
							v-for="item in WITHDRAW_STATUS_OPTIONS"
							:key="item.value"
							:label="item.label"
							:value="item.value"
						/>
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-button type="primary" @click="queryDrawList"> 查询 </el-button>
					<el-button @click="handlerReset(formRef)"> 重置 </el-button>
				</el-form-item>
				<span style="float: right;">
					<el-button type="success" @click="queryDrawList"> 刷新列表 </el-button>
				</span>
			</el-form>
		</page-main>
		<page-main>
			<el-alert
				show-icon
				title="MJ绘图历史说明"
				description="点击推荐的图片将会出现在画廊当中！"
				type="success"
			/>
		</page-main>
		<page-main style="width: 100%;">
			<el-table v-loading="loading" border :data="tableData" style="width: 100%;" size="large">
				<el-table-column prop="id" align="center" label="ID" width="70" />
				<!-- @vue-generic {DrawRecord} -->
				<el-table-column align="center" label="绘图结果" min-width="220">
					<template #default="{ row }">
						<div
							v-if="row.resultImages.length"
							class="draw-result-grid"
							:class="{ 'is-multiple': row.resultImages.length > 1 }"
						>
							<el-image
								v-for="(image, index) in row.resultImages.slice(0, 4)"
								:key="`${row.id}-${image.url}`"
								class="draw-result-image"
								preview-teleported
								fit="contain"
								:initial-index="index"
								:preview-src-list="getPreviewUrls(row.resultImages)"
								:src="image.url"
								referrerpolicy="no-referrer"
								lazy
								hide-on-click-modal
							>
								<template #error>
									<div class="draw-result-placeholder">加载失败</div>
								</template>
							</el-image>
						</div>
						<span v-else class="draw-result-empty"> 暂无图片结果 </span>
					</template>
				</el-table-column>
				<el-table-column label="用户信息" width="180">
					<template #default="{ row }">
						<div class="flex items-center">
							<el-avatar :size="30" :src="row.userInfo?.avatar" class="mr-2" />
							<div class="flex flex-col">
								<span class="text-sm font-medium">{{ row.userInfo?.username || '未知' }}</span>
								<span class="text-xs text-gray-400">{{ row.userInfo?.email }}</span>
							</div>
						</div>
					</template>
				</el-table-column>
				<el-table-column label="模型" width="100" align="center">
					<template #default="{ row }">
						<el-tag effect="plain" type="info">{{ row.mode || row.version || 'MJ' }}</el-tag>
					</template>
				</el-table-column>
				<el-table-column prop="fileInfo.cosUrl" align="center" label="推荐状态" width="90">
					<template #default="scope">
						<el-tag :type="scope.row.rec === 1 ? 'success' : 'primary'">
							{{ scope.row.rec === 1 ? '已推荐' : '未推荐' }}
						</el-tag>
					</template>
				</el-table-column>

				<!-- @vue-generic {DrawRecord} -->
				<el-table-column prop="status" align="center" label="绘图状态" width="105">
					<template #default="scope">
						<el-tag :type="scope.row.status === 3 ? 'success' : 'primary'">
							{{ DRAW_STATUS_MAP[scope.row.status] }}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column prop="fullPrompt" label="绘图指令" align="center" width="200">
					<template #default="scope">
						<el-popover placement="top" :width="400" trigger="click">
							<template #reference>
								<div class="answer">
									{{ scope.row.fullPrompt }}
								</div>
							</template>
							<div class="answer_container">
								{{ scope.row.fullPrompt }}
							</div>
						</el-popover>
					</template>
				</el-table-column>
				<el-table-column prop="progress" align="center" label="绘图进度" width="90" />

				<el-table-column prop="fileInfo.cosUrl" align="center" label="绘图尺寸" width="120">
					<template #default="{ row }">
						{{
							row.resultImages[0]?.width || row.fileInfo?.width
								? `${row.resultImages[0]?.width || row.fileInfo?.width}*${row.resultImages[0]?.height || row.fileInfo?.height}`
								: '---'
						}}
					</template>
				</el-table-column>

				<el-table-column prop="createdAt" label="提问时间" align="center" width="200">
					<template #default="scope">
						{{ utcToShanghaiTime(scope.row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
					</template>
				</el-table-column>

				<el-table-column fixed="right" label="操作" width="200" align="center">
					<template #default="scope">
						<el-popconfirm
							:title="`确认${scope.row.rec === 1 ? '取消推荐' : '推荐'}图片吗！`"
							width="260"
							icon-color="red"
							@confirm="recommendDrawImg(scope.row.id, scope.row.rec)"
						>
							<template #reference>
								<el-button link :type="scope.row.rec === 1 ? 'success' : ''" size="small">
									{{ scope.row.rec ? '取消推荐' : '推荐图片' }}
								</el-button>
							</template>
						</el-popconfirm>
						<el-popconfirm
							title="`确认删除此条记录么！"
							width="260"
							icon-color="red"
							@confirm="handleDelChatLog(scope.row.id)"
						>
							<template #reference>
								<el-button type="warning" size="small"> 删除记录 </el-button>
							</template>
						</el-popconfirm>
					</template>
				</el-table-column>
			</el-table>
			<el-row class="flex justify-end mt-5">
				<el-pagination
					v-model:current-page="formInline.page"
					v-model:page-size="formInline.size"
					class="mr-5"
					:page-sizes="[10, 20, 30, 50]"
					layout="total, sizes, prev, pager, next, jumper"
					:total="total"
					@size-change="queryDrawList"
					@current-change="queryDrawList"
				/>
			</el-row>
		</page-main>
	</div>
</template>

<style scoped>
.draw-result-grid {
  display: grid;
  width: 100%;
  height: 120px;
  place-items: center;
  overflow: hidden;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}

.draw-result-grid.is-multiple {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 2px;
}

.draw-result-image {
  width: 100%;
  height: 100%;
}

.draw-result-placeholder,
.draw-result-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}

.prompt,
.answer {
  width: 100%;
  max-height: 40px;
  white-space: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.answer_container {
  max-height: 500px;
  overflow: overlay;
}
</style>
