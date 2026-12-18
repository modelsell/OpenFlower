<script setup lang="ts">
import { lumaApi } from '@/api/modules/luma'

const queryState = reactive({
	page: 1,
	pageSize: 10,
})

const tableData = ref<Api.Luma.Info[]>([])

const getList = async () => {
	const resp = await lumaApi.list(queryState)
	console.log('resp', resp.data.rows)
	tableData.value = resp.data.rows
}

watchEffect(() => {
	getList()
})

const getStatusChina = (state: string) => {
	switch (state) {
		case 'completed':
			return '已完成'
		case 'pending':
			return '待处理'
		case 'processing':
			return '处理中'
		case 'failed':
			return '失败'
	}
	return state
}
</script>
<template>
	<div>
		<el-table
			:data="tableData"
			stripe>
			<el-table-column
				label="id"
				prop="id"
				width="50" />
			<el-table-column
				label="用户"
				prop="userId">
				<template #default="{ row }">
					<span>{{ row.user.username }}</span>
				</template>
			</el-table-column>
			<el-table-column
				label="视频链接"
				width="750"
				prop="video_url" />
			<el-table-column
				label="视频状态"
				prop="userId">
				<template #default="{ row }">
					<span>{{ getStatusChina(row.status) }}</span>
				</template>
			</el-table-column>
			<el-table-column
				label="失败原因"
				prop="failed_reason" />
			<el-table-column
				label="创作时间"
				prop="createdAt">
				<template #default="{ row }">
					<span>{{ new Date(row.createdAt).toLocaleString() }}</span>
				</template>
			</el-table-column>
			<el-table-column
				label="创作平台"
				prop="createdAt">
				<template #default="{ row }">
					<span>{{
						row.mode == 'lumaBigModel' ? '智谱生成' : 'luma生成'
					}}</span>
				</template>
			</el-table-column>
		</el-table>
		<!-- 分页 -->
		<div class="flex justify-between py-4">
			<div></div>
			<el-pagination
				@size-change="queryState.pageSize = $event"
				@current-change="queryState.page = $event"
				:current-page="queryState.page"
				:page-sizes="[10, 20, 30, 40]"
				:page-size="queryState.pageSize"
				layout="total, sizes, prev, pager, next, jumper"
				:total="tableData.length" />
		</div>
	</div>
</template>
