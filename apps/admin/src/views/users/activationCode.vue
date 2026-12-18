<route lang="yaml">
meta:
  title: 内测激活码管理
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import ApiActivation from '@/api/modules/activationCode'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const visible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()

const queryForm = reactive({
	code: '',
	batchName: '',
	status: '',
	page: 1,
	size: 15,
})

const form = reactive({
	id: undefined,
	code: '',
	totalCount: 1,
	batchName: '',
	expirationTime: '',
	status: 1,
})

const rules = reactive<FormRules>({
	totalCount: [{ required: true, message: '请输入可使用次数', trigger: 'blur' }],
})

async function getList() {
	loading.value = true
	try {
		const res: any = await ApiActivation.list(queryForm)
		// 很多封装的 axios 会自动解包，这里做一下兼容判断
		const data = res.data || res
		tableData.value = data.rows || []
		total.value = data.count || 0
	} catch (error) {}
	loading.value = false
}

function handleAdd() {
	isEdit.value = false
	visible.value = true
	Object.assign(form, {
		id: undefined,
		code: '',
		totalCount: 1,
		batchName: '',
		expirationTime: '',
		status: 1,
	})
}

async function reviewTask(row: any, approve: boolean) {
  await ElMessageBox.confirm(approve ? '已核对申请人与作品，确认发放单次激活码？' : '确认拒绝此作品申请？', '审核作品')
  await ApiActivation.reviewTask(row.id, approve)
  await getList()
}

function handleEdit(row: any) {
	isEdit.value = true
	visible.value = true
	Object.assign(form, {
		id: row.id,
		code: row.code,
		totalCount: row.totalCount,
		batchName: row.batchName,
		expirationTime: row.expirationTime,
		status: row.status,
	})
}

async function handleDelete(id: number) {
	ElMessageBox.confirm('确定删除该激活码吗？', '警告', { type: 'warning' }).then(async () => {
		const res: any = await ApiActivation.delete(id)
		if (res.success) {
			ElMessage.success('删除成功')
			getList()
		}
	})
}

async function submitForm() {
	formRef.value?.validate(async (valid) => {
		if (valid) {
			const res: any = isEdit.value
				? await ApiActivation.update(form)
				: await ApiActivation.create(form)
			if (res.success) {
				ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
				visible.value = false
				getList()
			}
		}
	})
}

async function handleBatchGenerate() {
	ElMessageBox.prompt('请输入生成数量', '批量生成', {
		confirmButtonText: '确定',
		cancelButtonText: '取消',
		inputPattern: /^[1-9]\d*$/,
		inputErrorMessage: '请输入正整数',
	}).then(async ({ value }) => {
		const res: any = await ApiActivation.batchGenerate({ count: Number(value), totalCount: 1, batchName: '批量生成' })
		if (res.success) {
			ElMessage.success(`成功生成 ${value} 个激活码`)
			getList()
		}
	})
}

onMounted(() => getList())
</script>

<template>
	<div>
		<page-main>
			<el-form :inline="true" :model="queryForm">
				<el-form-item label="激活码">
					<el-input v-model="queryForm.code" placeholder="搜索激活码" clearable @keyup.enter="getList" />
				</el-form-item>
				<el-form-item label="批次/备注">
					<el-input v-model="queryForm.batchName" placeholder="搜索批次" clearable @keyup.enter="getList" />
				</el-form-item>
				<el-form-item label="状态">
					<el-select v-model="queryForm.status" placeholder="全部" clearable style="width: 100px">
						<el-option label="有效" :value="1" />
						<el-option label="失效" :value="0" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-button type="primary" @click="getList">查询</el-button>
					<el-button type="success" @click="handleAdd">新增邀请码</el-button>
					<el-button type="warning" @click="handleBatchGenerate">批量生成</el-button>
				</el-form-item>
			</el-form>
		</page-main>

		<page-main>
			<el-table v-loading="loading" :data="tableData" stripe style="width: 100%">
				<el-table-column prop="id" label="ID" width="80" />
				<el-table-column prop="code" label="激活码" width="180">
					<template #default="{ row }">
						<b style="color: #409eff; font-family: monospace;">{{ row.code }}</b>
					</template>
				</el-table-column>
				<el-table-column prop="batchName" label="批次/备注" width="150" />
				<el-table-column label="使用情况" width="120" align="center">
					<template #default="{ row }">
						<el-tag :type="row.usedCount >= row.totalCount ? 'danger' : 'success'">
							{{ row.usedCount }} / {{ row.totalCount }}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column prop="status" label="状态" width="100" align="center">
					<template #default="{ row }">
						<el-tag :type="row.status === 1 ? 'success' : 'info'">
							{{ row.status === 1 ? '有效' : '已禁用' }}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column prop="expirationTime" label="过期时间" width="180">
					<template #default="{ row }">
						{{ row.expirationTime ? utcToShanghaiTime(row.expirationTime) : '永久有效' }}
					</template>
				</el-table-column>
				<el-table-column prop="createdAt" label="创建时间" width="180">
					<template #default="{ row }">
						{{ utcToShanghaiTime(row.createdAt) }}
					</template>
				</el-table-column>
				<el-table-column prop="taskUserId" label="任务申请人" width="110" />
        <el-table-column label="作品" width="100">
          <template #default="{ row }">
            <a v-if="row.taskEvidence" :href="row.taskEvidence" target="_blank" rel="noopener noreferrer">查看作品</a>
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="180"  align="center">
					<template #default="{ row }">
						<template v-if="row.taskUserId && row.status === 0">
              <el-button link type="primary" @click="reviewTask(row, true)">通过</el-button>
              <el-button link type="danger" @click="reviewTask(row, false)">拒绝</el-button>
            </template>
            <el-button v-if="!row.taskUserId" link type="primary" @click="handleEdit(row)">编辑</el-button>
						<el-button link type="danger" @click="handleDelete(row.id)">删除</el-button>
					</template>
				</el-table-column>
			</el-table>

			<el-row class="flex justify-end mt-5">
				<el-pagination
					v-model:current-page="queryForm.page"
					v-model:page-size="queryForm.size"
					:total="total"
					:page-sizes="[15, 30, 50, 100]"
					layout="total, sizes, prev, pager, next, jumper"
					@size-change="getList"
					@current-change="getList"
				/>
			</el-row>
		</page-main>

		<el-dialog v-model="visible" :title="isEdit ? '编辑激活码' : '新增激活码'" width="500px">
			<el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
				<el-form-item label="激活码" prop="code">
					<el-input v-model="form.code" placeholder="留空则自动生成" />
				</el-form-item>
				<el-form-item label="可使用次数" prop="totalCount">
					<el-input-number v-model="form.totalCount" :min="1" />
				</el-form-item>
				<el-form-item label="批次/备注" prop="batchName">
					<el-input v-model="form.batchName" placeholder="例如：媒体推广、内部测试" />
				</el-form-item>
				<el-form-item label="状态" prop="status">
					<el-radio-group v-model="form.status">
						<el-radio :label="1">有效</el-radio>
						<el-radio :label="0">锁定</el-radio>
					</el-radio-group>
				</el-form-item>
				<el-form-item label="过期时间" prop="expirationTime">
					<el-date-picker v-model="form.expirationTime" type="datetime" placeholder="选择日期时间" value-format="YYYY-MM-DD HH:mm:ss" />
				</el-form-item>
			</el-form>
			<template #footer>
				<el-button @click="visible = false">取消</el-button>
				<el-button type="primary" @click="submitForm">确定</el-button>
			</template>
		</el-dialog>
	</div>
</template>
