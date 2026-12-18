<route lang="yaml">
meta:
  title: 视频列表
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import { lumaApi } from '@/api/modules/luma'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

const loading = ref(false)
const total = ref(0)
const tableData = ref<Api.Luma.Info[]>([])

const formInline = reactive({
  page: 1,
  pageSize: 15,
})

async function queryList() {
  try {
    loading.value = true
    const res = await lumaApi.list(formInline)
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
      <el-form :inline="true" :model="formInline">
        <el-form-item>
          <el-button type="primary" @click="queryList">刷新</el-button>
        </el-form-item>
      </el-form>
    </page-main>

    <page-main>
      <el-table v-loading="loading" :data="tableData" style="width: 100%" stripe>
        <el-table-column label="预览" width="160">
          <template #default="{ row }">
            <video
              v-if="row.video_url"
              :src="row.video_url"
              controls
              style="width: 140px; height: 80px; object-fit: cover; border-radius: 4px;"
            ></video>
            <el-image
              v-else-if="row.cover_url"
              :src="row.cover_url"
              :preview-src-list="[row.cover_url]"
              fit="cover"
              style="width: 140px; height: 80px; border-radius: 4px;"
              preview-teleported
            />
          </template>
        </el-table-column>
        <el-table-column prop="prompt" label="提示词" min-width="200" show-overflow-tooltip />
        <el-table-column label="用户信息" width="180">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-avatar :size="24" :src="row.userInfo?.avatar" class="mr-2" />
              <span>{{ row.userInfo?.username || '未知用户' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
           <template #default="{ row }">
             <el-tag :type="row.status === 'completed' ? 'success' : row.status === 'failed' ? 'danger' : 'warning'">
               {{ row.status }}
             </el-tag>
           </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">
            {{ utcToShanghaiTime(row.createdAt, 'YYYY-MM-DD hh:mm:ss') }}
          </template>
        </el-table-column>
      </el-table>

      <div class="flex justify-end mt-5">
        <el-pagination
          v-model:current-page="formInline.page"
          v-model:page-size="formInline.pageSize"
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
