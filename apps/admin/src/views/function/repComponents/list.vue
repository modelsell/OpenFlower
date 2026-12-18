<script setup lang="ts">
import { onMounted, reactive, watchEffect } from 'vue'
import { ElMessage } from 'element-plus'

import Api from '@/api/modules/replicate'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

const queryState = reactive({
	page: 1,
	pageSize: 10,
})

const tableData = ref<Api.Luma.Info[]>([])

const getList = async () => {
	const resp = await Api.getList(queryState)
	console.log('resp', resp.data.list)
	tableData.value = resp.data.list
}

watchEffect(() => {
	getList()
})

async function handleDeletePackage(row: any) {
	await Api.Del(row.id)
	ElMessage.success('删除分类成功')
	getList()
}
</script>
<template>
	<div>
		<el-table
			stripe
			:data="tableData"
			style="width: 100%"
			size="large">
			<el-table-column
				prop="image_url"
				label="生成图片"
				width="220">
				<template #default="scope">
					<el-image
						style="height: 50px"
						:src="scope.row.image_url"
						fit="fill" />
				</template>
			</el-table-column>
			<el-table-column
				prop="type"
				label="模版类型">
				<template #default="scope">
					{{
						scope.row.type === 'ecommerce'
							? '虚拟试衣'
							: scope.row.type === 'alisticoutpainte'
								? '图像扩展'
								: '背景替换'
					}}
				</template>
			</el-table-column>

			<el-table-column
				prop="createdAt"
				label="生成时间">
				<template #default="{ row }">
					{{ utcToShanghaiTime(row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
				</template>
			</el-table-column>
			<el-table-column
				prop="status"
				label="生成状态">
				<template #default="scope">
					<el-tag
						:type="
							scope.row.status === 'starting'
								? 'info'
								: scope.row.status === 'succeeded'
									? 'success'
									: 'danger'
						">
						{{
							scope.row.status === 'starting'
								? '生成中'
								: scope.row.status === 'succeeded'
									? '成功'
									: '失败'
						}}
					</el-tag>
				</template>
			</el-table-column>
			<el-table-column
				prop="failed_reason"
				label="失败原因"
				width="300" />
			<el-table-column
				prop="createdAt"
				label="创建时间"
				width="200">
				<template #default="scope">
					{{ utcToShanghaiTime(scope.row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
				</template>
			</el-table-column>
			<el-table-column
				label="操作"
				width="200">
				<template #default="scope">
					<el-popconfirm
						title="确认删除么?"
						width="200"
						icon-color="red"
						@confirm="handleDeletePackage(scope.row)">
						<template #reference>
							<el-button
								link
								type="danger"
								size="small">
								删除
							</el-button>
						</template>
					</el-popconfirm>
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
