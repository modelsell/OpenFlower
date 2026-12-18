<route lang="yaml">
meta:
  title: key列表
</route>

<script lang="ts" setup>
import { onMounted, reactive } from 'vue'
import { ElMessage, type FormInstance } from 'element-plus'
import MusicApi from '@/api/modules/music'

import { RECOMMEND_STATUS, WITHDRAW_STATUS_OPTIONS } from '@/constants/index'

const createStatus = ref<any>([])
WITHDRAW_STATUS_OPTIONS.forEach((item) => {
	createStatus.value.push({
		label: item.label.replaceAll('生成', ''),
		value: item.value,
	})
})

const formRef = ref<FormInstance>()
const total = ref(0)
const loading = ref(false)

const formInline = reactive({
	rec: null,
	status: null,
	page: 1,
	size: 10,
})

interface OrderInfo {
	id: number
	status: number
	withdrawalAmount: number
	userId: number
	remark: string
	contactInformation: string
	auditStatus: number
	auditUserId: number
	createdAt: Date
	updatedAt: Date
	userInfo: {
		avatar: string
		username: string
		email: string
	}
}

const tableData = ref<OrderInfo[]>([])

async function queryDrawList() {
	try {
		loading.value = true
		const res = await MusicApi.getList(formInline)
		loading.value = false
		const { rows, count } = res.data
		total.value = count
		tableData.value = rows
	} catch (error) {
		loading.value = false
	}
}

function handlerReset(formEl: FormInstance | undefined) {
	formEl?.resetFields()
	queryDrawList()
}

async function recommendDrawImg(id: number) {
	const res = await MusicApi.recMjDrawImg({ id })
	ElMessage.success(res.data)
	queryDrawList()
}

async function handleDelChatLog(id) {
	const res = await MusicApi.delChatLog({ id })
	ElMessage.success(res.data)
	queryDrawList()
}

onMounted(() => {
	queryDrawList()
})
</script>

<template>
	<div>
		<page-main class="!my-0">
			<el-form
				ref="formRef"
				:inline="true"
				:model="formInline">
				<el-form-item
					label="推荐状态"
					prop="rec">
					<el-select
						v-model="formInline.rec"
						placeholder="请选择推荐状态"
						style="width: 160px"
						clearable>
						<el-option
							v-for="item in RECOMMEND_STATUS"
							:key="item.value"
							:label="item.label"
							:value="item.value" />
					</el-select>
				</el-form-item>
				<el-form-item
					label="生成状态"
					prop="status">
					<el-select
						v-model="formInline.status"
						placeholder="请选择生成状态"
						style="width: 160px"
						clearable>
						<el-option
							v-for="item in createStatus"
							:key="item.value"
							:label="item.label"
							:value="item.value" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-button
						@click="handlerReset(formRef)"
						icon="RefreshLeft">
						重置
					</el-button>
					<el-button
						type="primary"
						plain
						icon="Search"
						@click="queryDrawList">
						搜索
					</el-button>
				</el-form-item>
				<span style="float: right">
					<el-button
						type="success"
						@click="queryDrawList">
						刷新列表
					</el-button>
				</span>
			</el-form>
		</page-main>
		<page-main
			style="width: 100%"
			class="!my-0">
			<el-table
				v-loading="loading"
				:stripe="true"
				:data="tableData"
				style="width: 100%"
				size="default">
				<!-- <template #default="scope">
            <el-image
              style="height: 120px"
              preview-teleported
              fit="contain"
              :preview-src-list="[scope.row?.fileInfo?.cosUrl]"
              :src="scope.row?.fileInfo?.thumbImg"
              lazy
              hide-on-click-modal
            />
          </template> -->
				<el-table-column
					prop="id"
					align="center"
					label="ID"
					width="70" />
				<el-table-column
					prop="title"
					align="center"
					label="歌曲名称" />
				<el-table-column
					prop="chnCatName"
					align="center"
					label="歌曲风格" />
				<el-table-column
					prop="fileInfo.cosUrl"
					align="center"
					label="推荐状态"
					width="90">
					<template #default="scope">
						<el-tag :type="scope.row.rec === 1 ? 'success' : 'warning'">
							{{ scope.row.rec === 1 ? '已推荐' : '未推荐' }}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column
					prop="imageUrl"
					align="center"
					label="歌曲封面">
					<template #default="scope">
						<el-image
							v-if="scope.row?.imageUrl && scope.row?.imageUrl.length > 5"
							style="height: 80px"
							preview-teleported
							fit="contain"
							:preview-src-list="[scope.row?.imageUrl]"
							:src="scope.row?.imageUrl"
							lazy
							hide-on-click-modal />
						<span v-else>没有音乐嗷~</span>
					</template>
				</el-table-column>
				<el-table-column
					prop="userInfo"
					align="center"
					label="创作者">
					<template #default="scope">
						{{ scope.row.userInfo.username }}
					</template>
				</el-table-column>
				<el-table-column
					prop="userInfo"
					align="center"
					label="创作者头像">
					<template #default="scope">
						<el-avatar
							:size="40"
							:src="scope.row.userInfo.avatar" />
					</template>
				</el-table-column>
				<el-table-column
					fixed="right"
					label="操作"
					width="200"
					align="center">
					<template #default="scope">
						<el-popconfirm
							:title="`确认${
								scope.row.rec === 1 ? '取消推荐' : '推荐'
							}音乐吗！`"
							width="260"
							icon-color="red"
							@confirm="recommendDrawImg(scope.row.id, scope.row.rec)">
							<template #reference>
								<el-button
									:type="scope.row.rec === 1 ? 'warning' : 'primary'"
									size="small"
									:disabled="scope.row.status !== 3">
									{{ scope.row.rec ? '取消推荐' : '推荐音乐' }}
								</el-button>
							</template>
						</el-popconfirm>
						<el-popconfirm
							title="`确认删除此条记录么！"
							width="260"
							icon-color="red"
							@confirm="handleDelChatLog(scope.row.id)">
							<template #reference>
								<el-button
									type="danger"
									size="small">
									删除
								</el-button>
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
