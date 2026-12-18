<route lang="yaml">
meta:
  title: 消费记录
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import ApiUserBalance from '@/api/modules/userBalance'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

const loading = ref(false)
const total = ref(0)
const tableData = ref([])

const formInline = reactive({
  page: 1,
  size: 15,
})

async function queryList() {
  try {
    loading.value = true
    const res = await ApiUserBalance.queryAdminUsageLog(formInline)
    const { rows, count } = res.data
    tableData.value = rows
    total.value = count
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

function handlerReset() {
  formInline.page = 1
  queryList()
}

onMounted(() => {
  queryList()
})
</script>

<template>
  <div>
    <page-main>
      <el-alert title="说明" type="info" description="此处展示所有用户的算力/余额消耗记录" show-icon :closable="false" class="mb-4" />
      <el-table v-loading="loading" :data="tableData" style="width: 100%" stripe>
        <el-table-column label="用户信息" width="180">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-avatar :size="24" :src="row.avatar" class="mr-2" />
              <div class="flex flex-col">
                <span class="text-sm">{{ row.username || '未知用户' }}</span>
                <span class="text-xs text-gray-400">{{ row.email }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="变动类型" width="120" prop="type">
           <template #default="{ row }">
             <el-tag>{{ row.type }}</el-tag>
           </template>
        </el-table-column>
        <el-table-column label="变动金额" width="150">
          <template #default="{ row }">
            <span :class="row.amount > 0 ? 'text-green-500' : 'text-red-500'">
              {{ row.amount > 0 ? '+' : '' }}{{ row.amount }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="200" show-overflow-tooltip />
        <el-table-column label="时间" width="180">
          <template #default="{ row }">
            {{ utcToShanghaiTime(row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
          </template>
        </el-table-column>
      </el-table>

      <div class="flex justify-end mt-5">
        <el-pagination
          v-model:current-page="formInline.page"
          v-model:page-size="formInline.size"
          :page-sizes="[15, 30, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="queryList"
          @current-change="queryList"
        />
      </div>
    </page-main>
  </div>
</template>
