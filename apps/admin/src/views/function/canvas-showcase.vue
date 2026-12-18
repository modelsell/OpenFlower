<route lang="yaml">
meta:
  title: 精选推荐
</route>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, ElForm } from 'element-plus'
import CanvasShowcaseApi from '@/api/modules/canvasShowcase'
import { utcToShanghaiTime } from '@/utils/utcformatTime'

const loading = ref(false)
const total = ref(0)
const tableData = ref<CanvasShowcase.info[]>([])

const formInline = reactive({
  type: '',
  page: 1,
  pageSize: 15,
})

async function queryList() {
  try {
    loading.value = true
    const params: { page: number; pageSize: number; type?: string } = {
      page: formInline.page,
      pageSize: formInline.pageSize,
    }
    if (formInline.type) {
      params.type = formInline.type
    }
    const res = await CanvasShowcaseApi.list(params)
    tableData.value = res.rows || []
    total.value = res.count || 0
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

function handlerReset() {
  formInline.type = ''
  formInline.page = 1
  queryList()
}

// Edit/Add Dialog
const dialogState = reactive<{
  form: Partial<CanvasShowcase.info>
  isShow: boolean
  isLoading: boolean
}>({
  form: {},
  isShow: false,
  isLoading: false,
})

const clearForm = () => {
  dialogState.form = {}
  searchState.q = ''
  searchState.results = []
  searchState.selected = null
}

const editAc = (row: CanvasShowcase.info) => {
  dialogState.form = { ...row }
  dialogState.isShow = true
}

const formRef = ref<InstanceType<typeof ElForm>>()

const onSubmit = async () => {
  try {
    dialogState.isLoading = true
    const { id, canvasId, type, sortOrder, status } = dialogState.form
    if (id) {
      // Update existing
      await CanvasShowcaseApi.update({ id, type, sortOrder, status })
    } else {
      // Add new
      if (!canvasId && !searchState.selected) {
        ElMessage.warning('请选择一个画布')
        return
      }
      await CanvasShowcaseApi.add({
        canvasId: canvasId || searchState.selected!.canvasId,
        type: type || 'hero',
        sortOrder: sortOrder ?? 0,
        status: status ?? 1,
      })
    }
    ElMessage.success('操作成功')
    dialogState.isShow = false
    clearForm()
    queryList()
  } catch (error: any) {
    ElMessage.error(error?.message || '操作失败')
  } finally {
    dialogState.isLoading = false
  }
}

const delAc = async (row: CanvasShowcase.info) => {
  try {
    await ElMessageBox.confirm('确认删除该精选推荐吗？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await CanvasShowcaseApi.delete({ id: row.id })
    ElMessage.success('删除成功')
    queryList()
  } catch {
    // cancelled
  }
}

// Toggle status
const toggleStatus = async (row: CanvasShowcase.info) => {
  try {
    await CanvasShowcaseApi.update({ id: row.id, status: row.status === 1 ? 0 : 1 })
    ElMessage.success('状态更新成功')
    queryList()
  } catch (error: any) {
    ElMessage.error(error?.message || '操作失败')
  }
}

// Search canvas
const searchState = reactive<{
  q: string
  results: CanvasShowcase.canvasItem[]
  loading: boolean
  selected: CanvasShowcase.canvasItem | null
}>({
  q: '',
  results: [],
  loading: false,
  selected: null,
})

const searchCanvas = async () => {
  if (!searchState.q.trim()) {
    searchState.results = []
    return
  }
  try {
    searchState.loading = true
    const res = await CanvasShowcaseApi.searchCanvas({ q: searchState.q, pageSize: 20 })
    searchState.results = res.rows || []
  } catch {
    searchState.results = []
  } finally {
    searchState.loading = false
  }
}

const selectCanvas = (item: CanvasShowcase.canvasItem) => {
  searchState.selected = item
  dialogState.form.canvasId = item.canvasId
}

const openAddDialog = () => {
  clearForm()
  dialogState.form = { type: 'hero', sortOrder: 0, status: 1 }
  dialogState.isShow = true
}

onMounted(() => {
  queryList()
})
</script>

<template>
  <div>
    <page-main>
      <el-form :inline="true" :model="formInline">
        <el-form-item label="展位类型">
          <el-select v-model="formInline.type" placeholder="全部类型" clearable style="width: 140px">
            <el-option label="全部" value="" />
            <el-option label="Hero顶部" value="hero" />
            <el-option label="Feed推荐" value="feed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="queryList">查询</el-button>
          <el-button @click="handlerReset">重置</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="success" @click="openAddDialog">新增</el-button>
        </el-form-item>
      </el-form>
    </page-main>

    <page-main>
      <el-table v-loading="loading" :data="tableData" style="width: 100%" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="画布预览" width="120">
          <template #default="{ row }">
            <el-image
              v-if="row.canvas?.snapshotUrl"
              :src="row.canvas.snapshotUrl"
              :preview-src-list="[row.canvas.snapshotUrl]"
              fit="cover"
              style="width: 80px; height: 60px; border-radius: 4px;"
              preview-teleported
            />
            <div v-else style="width: 80px; height: 60px; background: #f5f7fa; display: flex; align-items: center; justify-content: center; color: #909399; font-size: 12px; border-radius: 4px;">
              无预览
            </div>
          </template>
        </el-table-column>
        <el-table-column label="画布标题" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.canvas?.title || row.canvasId }}
          </template>
        </el-table-column>
        <el-table-column prop="canvasId" label="画布ID" width="180" show-overflow-tooltip />
        <el-table-column prop="type" label="展位类型" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.type === 'hero'" type="primary">Hero顶部</el-tag>
            <el-tag v-else-if="row.type === 'feed'" type="success">Feed推荐</el-tag>
            <el-tag v-else>{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sortOrder" label="排序" width="80" />
        <!-- @vue-generic {CanvasShowcase.info} -->
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 1"
              @change="toggleStatus(row)"
              active-text="启用"
              inactive-text="禁用"
              inline-prompt
            />
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170">
          <template #default="{ row }">
            {{ utcToShanghaiTime(row.updatedAt, 'YYYY-MM-DD hh:mm:ss') }}
          </template>
        </el-table-column>
        <!-- @vue-generic {CanvasShowcase.info} -->
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editAc(row)">编辑</el-button>
            <el-popconfirm title="确认删除吗?" @confirm="delAc(row)">
              <template #reference>
                <el-button type="danger" link size="small">删除</el-button>
              </template>
            </el-popconfirm>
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

    <!-- Add/Edit Dialog -->
    <el-dialog
      :title="dialogState.form.id ? '编辑精选推荐' : '新增精选推荐'"
      v-model="dialogState.isShow"
      width="600px"
      :before-close="clearForm"
    >
      <el-form ref="formRef" :model="dialogState.form" label-width="100px">
        <!-- Canvas selection (only for new) -->
        <template v-if="!dialogState.form.id">
          <el-form-item label="搜索画布">
            <div style="width: 100%;">
              <div class="flex gap-2 mb-2">
                <el-input
                  v-model="searchState.q"
                  placeholder="输入画布名称或ID搜索"
                  clearable
                  @keyup.enter="searchCanvas"
                  style="flex: 1;"
                />
                <el-button type="primary" @click="searchCanvas" :loading="searchState.loading">搜索</el-button>
              </div>

              <!-- Selected canvas display -->
              <div v-if="searchState.selected" class="mb-2 p-2 border rounded flex items-center gap-3 bg-green-50">
                <el-image
                  v-if="searchState.selected.snapshotUrl"
                  :src="searchState.selected.snapshotUrl"
                  fit="cover"
                  style="width: 60px; height: 45px; border-radius: 4px;"
                />
                <div class="flex-1 min-w-0">
                  <div class="font-medium truncate">{{ searchState.selected.title || '未命名' }}</div>
                  <div class="text-xs text-gray-500 truncate">{{ searchState.selected.canvasId }}</div>
                </div>
                <el-tag type="success" size="small">已选择</el-tag>
              </div>

              <!-- Search results -->
              <div v-if="searchState.results.length > 0" class="border rounded max-h-48 overflow-y-auto">
                <div
                  v-for="item in searchState.results"
                  :key="item.canvasId"
                  class="p-2 flex items-center gap-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                  :class="{ 'bg-blue-50': searchState.selected?.canvasId === item.canvasId }"
                  @click="selectCanvas(item)"
                >
                  <el-image
                    v-if="item.snapshotUrl"
                    :src="item.snapshotUrl"
                    fit="cover"
                    style="width: 60px; height: 45px; border-radius: 4px; flex-shrink: 0;"
                  />
                  <div v-else style="width: 60px; height: 45px; background: #f5f7fa; border-radius: 4px; flex-shrink: 0;" />
                  <div class="flex-1 min-w-0">
                    <div class="font-medium truncate">{{ item.title || '未命名' }}</div>
                    <div class="text-xs text-gray-500 truncate">{{ item.canvasId }}</div>
                  </div>
                </div>
              </div>
              <div v-else-if="searchState.q && !searchState.loading" class="text-gray-400 text-sm">
                暂无搜索结果
              </div>
            </div>
          </el-form-item>
        </template>

        <!-- Show selected canvas info when editing -->
        <template v-else>
          <el-form-item label="关联画布">
            <div class="flex items-center gap-3">
              <el-image
                v-if="dialogState.form.canvas?.snapshotUrl"
                :src="dialogState.form.canvas.snapshotUrl"
                fit="cover"
                style="width: 80px; height: 60px; border-radius: 4px;"
              />
              <div>
                <div class="font-medium">{{ dialogState.form.canvas?.title || '未命名' }}</div>
                <div class="text-xs text-gray-500">{{ dialogState.form.canvasId }}</div>
              </div>
            </div>
          </el-form-item>
        </template>

        <el-form-item label="展位类型">
          <el-select v-model="dialogState.form.type" placeholder="请选择展位类型">
            <el-option label="Hero顶部大图" value="hero" />
            <el-option label="Feed置顶推荐" value="feed" />
          </el-select>
        </el-form-item>

        <el-form-item label="排序权重">
          <el-input-number v-model="dialogState.form.sortOrder" :min="0" :max="9999" />
          <span class="text-gray-400 text-xs ml-2">数值越小越靠前</span>
        </el-form-item>

        <el-form-item label="状态">
          <el-switch
            v-model="dialogState.form.status"
            :active-value="1"
            :inactive-value="0"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogState.isShow = false">取消</el-button>
        <el-button type="primary" @click="onSubmit" :loading="dialogState.isLoading">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>
