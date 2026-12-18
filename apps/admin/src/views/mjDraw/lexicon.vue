<route lang="yaml">
meta:
  title: key列表
</route>

<script lang="ts" setup>
import { uploadHeaders } from '@/api/upload'
import { onMounted, reactive } from 'vue'
import { ElMessage, FormRules, type FormInstance } from 'element-plus'
import ApiChat from '@/api/modules/chat'
import MusicApi from '@/api/modules/music'
import FileUpload from '@/components/FileUpload/index.vue'
import ImagesUpload from '@/components/ImageUpload/index.vue'

import { WITHDRAW_STATUS_OPTIONS } from '@/constants/index'
import LexiconApi from '@/api/modules/lexicon'
import Api from '@/api/modules/app'

const createStatus = ref<any>([])
WITHDRAW_STATUS_OPTIONS.forEach((item) => {
	createStatus.value.push({
		label: item.label.replaceAll('绘制', ''),
		value: item.value,
	})
})
const actionUrl = import.meta.env.VITE_APP_API_BASEURL + '/upload/file'
const formRef = ref<FormInstance>()
const total = ref(0)
const loading = ref(false)

const formInline = reactive({
	status: null,
	page: 1,
	size: 10,
})

const tableData = ref<Tp.Lexicon[]>([])

async function queryDrawList() {
	try {
		loading.value = true
		const res = await Api.getLexiconList(formInline)
		loading.value = false
		console.log('res', res.data)
		// const { rows, count } = res.data
		total.value = res.data.total
		tableData.value = res.data.list
	} catch (error) {
		loading.value = false
	}
}

function handlerReset(formEl: FormInstance | undefined) {
	formEl?.resetFields()
	queryDrawList()
}

const allLexiconCate = ref<Tp.LexiconCate[]>([])
const isShow = ref(false)
const lexiconForm = reactive<Partial<Tp.Lexicon>>({})
const activeInfo = ref<Tp.Lexicon | undefined>()
const lexiconFormRef = ref<FormInstance>()
const lexiconFormRules = reactive<FormRules>({
	category: [{ required: true, message: '请输入分类', trigger: 'blur' }],
	cnKeyword: [{ required: true, message: '请输入中文关键词', trigger: 'blur' }],
	enKeyword: [{ required: true, message: '请输入英文关键词', trigger: 'blur' }],
	status: [{ required: true, message: '请选择状态', trigger: 'blur' }],
	sort: [{ required: true, message: '请输入排序', trigger: 'blur' }],
})

onMounted(async () => {
	try {
		allLexiconCate.value = (await LexiconApi.getCateList()).data
	} catch (error) {}
	queryDrawList()
})
const clearForm = () => {
	lexiconForm.category = ''
	lexiconForm.cnKeyword = ''
	lexiconForm.enKeyword = ''
	lexiconForm.status = 0
	lexiconForm.sort = 0
	lexiconForm.image = ''
	lexiconForm.id = 0
}
const onAdd = async () => {
	await lexiconFormRef.value?.validate()
	if (!lexiconForm.image) {
		return ElMessage.error('请上传图片')
	}
	if (lexiconForm.id && activeInfo.value) {
		await onUpdate({
			...activeInfo.value,
			...lexiconForm,
		})
	} else {
		await LexiconApi.addLexicon({
			...lexiconForm,
			status: lexiconForm.status ? 1 : 0,
		})
	}
	isShow.value = false
	ElMessage.success(`${lexiconForm.id ? '更新' : '添加'}成功`)
	queryDrawList()
	clearForm()
}
const onUpdate = async (row: Tp.Lexicon) => {
	if (!row.image) {
		return ElMessage.error('请上传图片')
	}
	await LexiconApi.updateLexicon({
		...row,
		status: row.status ? 1 : 0,
	})
	clearForm()
	queryDrawList()
}
const changeStatus = async (row: Tp.Lexicon) => {
	await onUpdate({
		...row,
		status: row.status ? 0 : 1,
	})
	ElMessage.success('修改成功')
}
const AcEdit = (row: Tp.Lexicon) => {
	activeInfo.value = row
	lexiconForm.id = row.id
	lexiconForm.category = row.category
	lexiconForm.cnKeyword = row.cnKeyword
	lexiconForm.enKeyword = row.enKeyword
	lexiconForm.status = row.status
	lexiconForm.sort = row.sort
	lexiconForm.image = row.image
	isShow.value = true
}
const AcShow = () => {
	clearForm()
	isShow.value = true
}
const AcDel = async (row: Tp.Lexicon) => {
	await LexiconApi.delLexicon(row.id)
	ElMessage.success('删除成功')
	queryDrawList()
}
const pageStore = reactive({
	val: '',
})
</script>

<template>
	<div>
		<page-main>
			<el-form
				ref="formRef"
				:inline="true"
				:model="formInline">
				<el-form-item
					label="内容搜索"
					prop="status">
					<el-input
						placeholder="请输入"
						v-model:model-value="pageStore.val" />
				</el-form-item>
				<el-form-item>
					<el-button
						type="primary"
						@click="queryDrawList">
						查询
					</el-button>
					<el-button @click="handlerReset(formRef)"> 重置 </el-button>
				</el-form-item>
				<span style="float: right">
					<el-button
						type="primary"
						@click="AcShow">
						新增
					</el-button>
					<el-dialog
						v-model="isShow"
						:title="lexiconForm.id ? '编辑' : '新增'"
						width="40%">
						<el-form
							:rules="lexiconFormRules"
							:model="lexiconForm"
							label-width="auto"
							ref="lexiconFormRef">
							<el-form-item
								label="分类"
								prop="category">
								<el-select
									style="width: 177px"
									v-model="lexiconForm.category"
									placeholder="请选择分类"
									clearable
									filterable>
									<el-option
										v-for="item in allLexiconCate"
										:key="item.id"
										:label="item.name"
										:value="item.id">
									</el-option>
								</el-select>
							</el-form-item>
							<el-form-item
								label="中文关键词"
								prop="cnKeyword">
								<el-input v-model="lexiconForm.cnKeyword" />
							</el-form-item>
							<el-form-item
								label="英文关键词"
								prop="enKeyword">
								<el-input v-model="lexiconForm.enKeyword" />
							</el-form-item>
							<el-form-item
								label="状态"
								prop="status">
								<el-switch
									v-model="lexiconForm.status"
									:active-value="1"
									:inactive-value="0" />
							</el-form-item>
							<el-form-item
								label="排序"
								prop="sort">
								<el-input-number v-model="lexiconForm.sort" />
							</el-form-item>
							<el-form-item
								label="图片"
								prop="image">
								<ImagesUpload
									v-model:url="lexiconForm.image"
									:action="actionUrl" :headers="uploadHeaders(actionUrl)">
									<img
										v-if="lexiconForm.image"
										:src="lexiconForm.image"
										style="width: 100px"
										class="avatar" />
								</ImagesUpload>
							</el-form-item>
						</el-form>
						<template #footer>
							<span>
								<el-button @click="isShow = false">取消</el-button>
								<el-button
									type="primary"
									@click="onAdd"
									>确认</el-button
								>
							</span>
						</template>
					</el-dialog>
				</span>
			</el-form>
		</page-main>
		<page-main style="width: 100%">
			<el-table
				v-loading="loading"
				border
				:data="tableData"
				style="width: 100%"
				size="large">
				<el-table-column
					prop="id"
					align="center"
					label="ID"
					width="70" />
				<el-table-column
					prop="enKeyword"
					align="center"
					label="关键字英文" />
				<el-table-column
					prop="cnKeyword"
					align="center"
					label="关键字中文" />
				<el-table-column
					prop="category"
					align="center"
					label="所属类别" />
				<el-table-column
					prop="status"
					align="center"
					label="状态">
					<template #default="scope">
						<el-switch
							v-model="scope.row.status"
							@click="changeStatus(scope.row)"
							:active-value="1"
							:inactive-value="0" />
					</template>
				</el-table-column>
				<el-table-column
					prop="imageUrl"
					align="center"
					label="图片">
					<template #default="scope">
						<el-image
							v-if="scope.row?.image"
							style="height: 120px"
							preview-teleported
							fit="contain"
							:preview-src-list="[scope.row?.image]"
							:src="scope.row?.image"
							lazy
							hide-on-click-modal />
						<span v-else>没有图片嗷~</span>
					</template>
				</el-table-column>
				<el-table-column
					prop="userInfo"
					align="center"
					label="操作">
					<template #default="scope">
						<el-button
							type="primary"
							@click="AcEdit(scope.row)">
							编辑
						</el-button>
						<el-popconfirm
							title="确认删除吗?"
							@confirm="AcDel(scope.row)">
							<template #reference>
								<el-button type="danger">删除</el-button>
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
					@current-change="queryDrawList" />
			</el-row>
		</page-main>
	</div>
</template>
