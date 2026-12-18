<route lang="yaml">
meta:
  title: 团队列表
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ApiTeam from '@/api/modules/team'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

const loading = ref(false)
const total = ref(0)
const tableData = ref([])

const memberVisible = ref(false)
const memberLoading = ref(false)
const memberList = ref([])
const currentTeamName = ref('')

const formInline = reactive({
  q: '',
  page: 1,
  size: 15,
})

async function queryList() {
  try {
    loading.value = true
    const res = await ApiTeam.list(formInline)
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
  formInline.q = ''
  formInline.page = 1
  queryList()
}

async function handleViewMembers(row: any) {
  currentTeamName.value = row.name
  memberVisible.value = true
  memberLoading.value = true
  memberList.value = []
  try {
    const res = await ApiTeam.members({ teamId: row.id })
    memberList.value = res.data.rows
  } catch (error) {
    console.error(error)
    ElMessage.error('获取成员列表失败')
  } finally {
    memberLoading.value = false
  }
}

async function handleDelete(row: any) {
  try {
    await ElMessageBox.confirm('确认删除该团队吗？此操作不可恢复！', '警告', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    ElMessage.warning('删除功能暂未开放给管理员')
  } catch (error) {
    // cancel
  }
}

onMounted(() => {
  queryList()
})
</script>

<template>
  <div>
    <page-main>
      <el-form :inline="true" :model="formInline">
        <el-form-item label="搜索">
          <el-input v-model="formInline.q" placeholder="团队名称/所有者" clearable @keyup.enter="queryList" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="queryList">查询</el-button>
          <el-button @click="handlerReset">重置</el-button>
        </el-form-item>
      </el-form>
    </page-main>

    <page-main>
      <el-table v-loading="loading" :data="tableData" style="width: 100%" stripe>
        <el-table-column prop="name" label="团队名称" min-width="150" show-overflow-tooltip />
        <el-table-column label="所有者" width="180">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-avatar :size="24" :src="row.ownerAvatar" class="mr-2" />
              <span>{{ row.ownerUsername || '未知用户' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="memberCount" label="成员数量" width="100" align="center" />
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">
            {{ utcToShanghaiTime(row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleViewMembers(row)">查看成员</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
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

    <el-dialog v-model="memberVisible" :title="`团队成员 - ${currentTeamName}`" width="600px">
      <el-table v-loading="memberLoading" :data="memberList" style="width: 100%" stripe max-height="400">
        <el-table-column label="用户" min-width="150">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-avatar :size="24" :src="row.user?.avatar" class="mr-2" />
              <span>{{ row.user?.username || '未知用户' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="100">
          <template #default="{ row }">
            <el-tag :type="row.role === 'owner' ? 'warning' : 'info'">{{ row.role === 'owner' ? '所有者' : '成员' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="加入时间" width="180">
          <template #default="{ row }">
            {{ utcToShanghaiTime(row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>
