<route lang="yaml">
meta:
  title: 账户变更记录
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import type { FormInstance } from 'element-plus'
import ApiUserBalance from '@/api/modules/userBalance'
import type { UserStatus } from '@/constants/index'
import {
	RECHARGE_TYPE_MAP,
	RECHARGE_TYPE_OPTIONS,
	USER_STATUS_MAP,
	USER_STATUS_TYPE_MAP,
} from '@/constants/index'
import { utcToShanghaiTime } from '@/utils/utcformatTime'
import ApiUsre from '@/api/modules/user'

const formRef = ref<FormInstance>()
const total = ref(0)
const loading = ref(false)

const formInline = reactive({
	userId: '',
	rechargeType: '',
	packageId: '',
	page: 1,
	size: 15,
})

interface AccountLog {
	id: number
	userId: number
	status?: UserStatus
	rechargeType: keyof typeof RECHARGE_TYPE_MAP
	model3Count: number
	model4Count: number
	drawMjCount: number
	days: number
	createdAt: string
}

const userList = ref<Api.UserOption[]>([])
const tableData = ref<AccountLog[]>([])

async function queryAllAccountLog() {
	try {
		loading.value = true
		const res = await ApiUserBalance.queryUserAccountLog(formInline)
		const { rows, count } = res.data
		loading.value = false
		total.value = count
		tableData.value = rows
	} catch (error) {
		loading.value = false
	}
}

async function handlerSearchUser(val: string) {
	const res = await ApiUsre.queryAllUser({ size: 30, keyword: val })
	userList.value = res.data.rows
}

function handlerReset(formEl: FormInstance | undefined) {
	formEl?.resetFields()
	queryAllAccountLog()
}

onMounted(() => queryAllAccountLog())
</script>

<template>
	<div>
		<page-main style="width: 100%">
			<el-form
				style="margin-bottom: 20px"
				ref="formRef"
				:inline="true"
				:model="formInline">
				<el-form-item
					label="用户名称"
					prop="userId">
					<el-select
						style="width: 150px"
						v-model="formInline.userId"
						filterable
						clearable
						remote
						reserve-keyword
						placeholder="昵称|手机号|邮箱"
						remote-show-suffix
						:remote-method="handlerSearchUser">
						<el-option
							v-for="item in userList"
							:key="item.id"
							:label="item.username"
							:value="item.id" />
					</el-select>
				</el-form-item>
				<el-form-item
					label="充值类型"
					prop="rechargeType">
					<el-select
						style="width: 150px"
						v-model="formInline.rechargeType"
						placeholder="请选择充值类型"
						clearable>
						<el-option
							v-for="item in RECHARGE_TYPE_OPTIONS"
							:key="item.value"
							:label="item.label"
							:value="item.value" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-button
						type="primary"
						@click="queryAllAccountLog">
						查询
					</el-button>
					<el-button @click="handlerReset(formRef)"> 重置 </el-button>
				</el-form-item>
			</el-form>
			<el-table
				v-loading="loading"
				stripe
				:data="tableData"
				style="width: 100%"
				size="large">
				<el-table-column
					prop="avatar"
					label="用户头像"
					width="120"
					fixed>
					<template #default="scope">
						<el-avatar :src="scope.row.avatar" />
					</template>
				</el-table-column>
				<el-table-column
					prop="username"
					label="用户名称"
					width="150"
					fixed />
				<el-table-column
					prop="id"
					label="用户ID"
					width="80" />
				<el-table-column
					prop="uid"
					label="订单ID"
					width="130" />
				<el-table-column
					prop="email"
					label="用户邮箱"
					width="250"
					align="left" />
				<!-- @vue-generic {AccountLog} -->
				<el-table-column
					prop="rechargeType"
					label="充值类型"
					width="160"
					align="center">
					<template #default="scope">
						<el-tag type="success">
							{{
								scope.row?.rechargeType
									? RECHARGE_TYPE_MAP[scope.row?.rechargeType]
									: '---'
							}}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column
					prop="model3Count"
					label="基础模型额度"
					width="120"
					align="center" />
				<el-table-column
					prop="model4Count"
					label="高级模型额度"
					width="120"
					align="center" />
				<el-table-column
					prop="drawMjCount"
					label="绘画余额额度"
					width="120"
					align="center" />
				<el-table-column
					label="额度有效期"
					width="170"
					align="center">
					<template #default="scope">
						<el-tag type="success">
							{{ scope.row?.days <= 0 ? '永久时效' : `${scope.row?.days}天` }}
						</el-tag>
					</template>
				</el-table-column>
				<!-- @vue-generic {AccountLog} -->
				<el-table-column
					prop="status"
					label="用户状态"
					width="120"
					align="center">
					<template #default="{ row }">
						<el-tag v-if="row.status != null" :type="USER_STATUS_TYPE_MAP[row.status]">
							{{ USER_STATUS_MAP[row.status] }}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column
					prop="createdAt"
					label="充值时间"
					width="200"
					align="center">
					<template #default="scope">
						{{ utcToShanghaiTime(scope.row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
					</template>
				</el-table-column>
			</el-table>
			<el-row class="flex justify-end mt-5">
				<el-pagination
					v-model:current-page="formInline.page"
					v-model:page-size="formInline.size"
					class="mr-5"
					:page-sizes="[15, 30, 50, 100]"
					layout="total, sizes, prev, pager, next, jumper"
					:total="total"
					@size-change="queryAllAccountLog"
					@current-change="queryAllAccountLog" />
			</el-row>
		</page-main>
	</div>
</template>
