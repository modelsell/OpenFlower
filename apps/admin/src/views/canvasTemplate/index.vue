<route lang="yaml">
meta:
  title: 画布模板
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref, nextTick } from "vue"
import { ElMessage, type FormInstance, type FormRules } from "element-plus"
import { Plus } from "@element-plus/icons-vue"
import ApiTemplate from "@/api/modules/canvasTemplate"
import ImagesUpload from "@/components/ImageUpload/index.vue"
import { utcToShanghaiTime } from "@/utils/utcformatTime"

const STATUS_OPTIONS = [
  { label: "全部", value: "" },
  { label: "上架", value: 1 },
  { label: "下架", value: 0 },
]

const CATEGORY_OPTIONS = [
  { label: "文本", value: "text" },
  { label: "图像", value: "image" },
  { label: "视频", value: "video" },
  { label: "音乐", value: "music" },
  { label: "工作流", value: "workflow" },
]
const CATEGORY_LABEL: Record<string, string> = {
  text: "文本",
  image: "图像",
  video: "视频",
  music: "音乐",
  workflow: "工作流",
}

const formRef = ref<FormInstance>()
const formPackageRef = ref<FormInstance>()
const total = ref(0)
const visible = ref(false)
const loading = ref(false)
const captureLoading = ref(false)
const activeTemplateId = ref(0)

const formInline = reactive({
  title: "",
  status: "",
  page: 1,
  size: 20,
})

const formPackage = reactive({
  title: "",
  description: "",
  coverUrl: "",
  category: "",
  tags: "",
  order: 100,
  status: 1,
  content: "",
  snapshotUrl: "",
  sourceCanvasId: "",
})

const captureInput = ref("")
const importInputRef = ref<HTMLInputElement | null>(null)
const exportLoading = ref(false)
const importLoading = ref(false)

const rules = reactive<FormRules>({
  title: [{ required: true, message: "请输入模板名称", trigger: "blur" }],
  description: [{ required: true, message: "请输入模板简介", trigger: "blur" }],
  coverUrl: [{ required: true, message: "请上传封面图", trigger: "change" }],
  category: [{ required: true, message: "请选择分类", trigger: "change" }],
})

const tableData = ref<any[]>([])

const dialogTitle = computed(() => (activeTemplateId.value ? "编辑模板" : "新增模板"))
const dialogButton = computed(() => (activeTemplateId.value ? "确认更新" : "确认新增"))

async function queryList() {
  try {
    loading.value = true
    const params: any = { page: formInline.page, size: formInline.size }
    if (formInline.title) params.title = formInline.title
    if (formInline.status !== "") params.status = formInline.status
    const res: any = await ApiTemplate.queryTemplates(params)
    const { rows, total: t } = res.data || {}
    tableData.value = rows || []
    total.value = t || 0
  } finally {
    loading.value = false
  }
}

function resetForm() {
  activeTemplateId.value = 0
  captureInput.value = ""
  Object.assign(formPackage, {
    title: "",
    description: "",
    coverUrl: "",
    category: "",
    tags: "",
    order: 100,
    status: 1,
    content: "",
    snapshotUrl: "",
    sourceCanvasId: "",
  })
}

function handleEdit(row: any) {
  activeTemplateId.value = row.id
  nextTick(() => {
    Object.assign(formPackage, {
      title: row.title || "",
      description: row.description || "",
      coverUrl: row.coverUrl || "",
      category: row.category || "",
      tags: Array.isArray(row.tags) ? row.tags.join(",") : "",
      order: row.order ?? 100,
      status: row.status ?? 1,
      content: row.content || "",
      snapshotUrl: row.snapshotUrl || "",
      sourceCanvasId: row.sourceCanvasId || "",
    })
  })
  visible.value = true
}

async function handleDelete(row: any) {
  await ApiTemplate.delTemplate({ id: row.id })
  ElMessage.success("删除成功")
  queryList()
}

async function handleToggleStatus(row: any) {
  const next = row.status === 1 ? 0 : 1
  await ApiTemplate.toggleStatus({ id: row.id, status: next })
  ElMessage.success(next === 1 ? "已上架" : "已下架")
  queryList()
}

async function handleCapture() {
  const id = String(captureInput.value || "").trim()
  if (!id) {
    ElMessage.warning("请输入画布 canvasId")
    return
  }
  try {
    captureLoading.value = true
    const res: any = await ApiTemplate.captureFromCanvas({ sourceCanvasId: id })
    const data = res.data || {}
    formPackage.content = data.content || ""
    formPackage.snapshotUrl = data.snapshotUrl || ""
    formPackage.sourceCanvasId = data.sourceCanvasId || id
    if (!formPackage.title && data.title) formPackage.title = data.title
    ElMessage.success("已抓取画布内容到当前模板")
  } finally {
    captureLoading.value = false
  }
}

function handleAdd() {
  resetForm()
  visible.value = true
}

function handleCloseDialog() {
  resetForm()
}

async function handleSubmit() {
  formPackageRef.value?.validate(async (valid) => {
    if (!valid) return
    // content 仅新增时必填;编辑时不强制(原 content 不会因为表单空而被清空,后端是 PATCH 语义)
    if (!activeTemplateId.value && !formPackage.content) {
      ElMessage.warning("请先从一个已存在的画布抓取内容,否则模板没有可克隆的画布数据")
      return
    }
    const params: any = {
      title: formPackage.title,
      description: formPackage.description,
      coverUrl: formPackage.coverUrl,
      snapshotUrl: formPackage.snapshotUrl,
      sourceCanvasId: formPackage.sourceCanvasId,
      category: formPackage.category,
      order: Number(formPackage.order || 0),
      status: Number(formPackage.status ?? 1),
      tags: formPackage.tags
        ? String(formPackage.tags)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    }
    // 仅在表单实际抓取了画布内容时才提交 content,避免空字符串覆盖已有 content
    if (formPackage.content) params.content = formPackage.content
    if (activeTemplateId.value) params.id = activeTemplateId.value
    await ApiTemplate.setTemplate(params)
    ElMessage.success("操作成功")
    visible.value = false
    resetForm()
    queryList()
  })
}

async function handleExport() {
  try {
    exportLoading.value = true
    const res: any = await ApiTemplate.exportTemplates()
    const payload = res?.data || res
    if (!payload || !Array.isArray(payload.list)) {
      ElMessage.error("导出失败:返回数据格式异常")
      return
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    const stamp = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = `canvas-templates-${stamp}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ElMessage.success(`已导出 ${payload.count} 条模板`)
  } catch (e: any) {
    ElMessage.error(e?.message || "导出失败")
  } finally {
    exportLoading.value = false
  }
}

function triggerImport() {
  importInputRef.value?.click()
}

async function handleImport(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  importLoading.value = true
  try {
    const text = await file.text()
    let parsed: any
    try {
      parsed = JSON.parse(text)
    } catch {
      ElMessage.error("文件不是合法的 JSON")
      return
    }
    const list = Array.isArray(parsed) ? parsed : parsed?.list
    if (!Array.isArray(list) || list.length === 0) {
      ElMessage.error("文件中没有可导入的模板列表")
      return
    }
    const res: any = await ApiTemplate.importTemplates({ list, overwrite: true })
    const stat = res?.data || res
    ElMessage.success(
      `导入完成:新增 ${stat?.created || 0}、更新 ${stat?.updated || 0}、跳过 ${stat?.skipped || 0}(共 ${stat?.total || list.length})`,
    )
    queryList()
  } catch (e: any) {
    ElMessage.error(e?.message || "导入失败")
  } finally {
    importLoading.value = false
    if (importInputRef.value) importInputRef.value.value = ""
  }
}

onMounted(() => {
  queryList()
})
</script>

<template>
  <div>
    <page-main>
      <el-form ref="formRef" :inline="true" :model="formInline">
        <el-form-item label="模板名称">
          <el-input v-model="formInline.title" placeholder="请输入模板名称" clearable @keyup.enter="queryList" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="formInline.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option v-for="item in STATUS_OPTIONS" :key="String(item.value)" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="queryList">查询</el-button>
        </el-form-item>
        <span style="float: right;">
          <el-button :loading="exportLoading" @click="handleExport">导出 JSON</el-button>
          <el-button :loading="importLoading" @click="triggerImport">导入 JSON</el-button>
          <input ref="importInputRef" type="file" accept="application/json,.json" class="hidden" style="display:none" @change="handleImport" />
          <el-button type="success" @click="handleAdd">
            新增模板
            <el-icon class="ml-3"><Plus /></el-icon>
          </el-button>
        </span>
      </el-form>
    </page-main>

    <page-main>
      <el-alert
        show-icon
        title="使用说明"
        description="模板用于用户在画布工具栏选择并一键克隆为新画布。运营可在 admin 直接新建模板,或审核用户在画布端通过『发布到模板』提交的待审核模板(默认下架)。"
        type="success"
      />
    </page-main>

    <page-main style="width: 100%;">
      <el-table v-loading="loading" border :data="tableData" style="width: 100%" size="large">
        <el-table-column prop="coverUrl" align="center" label="封面" width="120">
          <template #default="scope">
            <el-image
              v-if="scope.row.coverUrl"
              :src="scope.row.coverUrl"
              style="width: 80px; height: 50px; border-radius: 4px"
              fit="cover"
            />
            <span v-else style="color: #999">无封面</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" align="center" label="模板名称" min-width="180" />
        <el-table-column prop="category" align="center" label="分类" width="100">
          <template #default="scope">
            <el-tag v-if="scope.row.category" size="small">{{ CATEGORY_LABEL[scope.row.category] || scope.row.category }}</el-tag>
            <span v-else style="color: #999">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="description" align="center" label="简介" min-width="220" show-overflow-tooltip />
        <el-table-column prop="order" align="center" label="排序" width="80" />
        <el-table-column prop="useCount" align="center" label="使用次数" width="100" />
        <el-table-column prop="status" align="center" label="状态" width="120">
          <template #default="scope">
            <el-switch
              :model-value="scope.row.status === 1"
              @change="() => handleToggleStatus(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" align="center" label="创建时间" width="160">
          <template #default="scope">
            {{ utcToShanghaiTime(scope.row.createdAt, 'YYYY-MM-DD HH:mm') }}
          </template>
        </el-table-column>
        <el-table-column fixed="right" label="操作" width="180">
          <template #default="scope">
            <el-button link type="primary" size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-popconfirm title="确认删除该模板?" width="200" icon-color="red" @confirm="handleDelete(scope.row)">
              <template #reference>
                <el-button link type="danger" size="small">删除</el-button>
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
          @size-change="queryList"
          @current-change="queryList"
        />
      </el-row>
    </page-main>

    <el-dialog v-model="visible" :close-on-click-modal="false" :title="dialogTitle" width="900" @close="handleCloseDialog">
      <el-form ref="formPackageRef" :model="formPackage" :rules="rules" label-position="top">
        <el-row :gutter="24">
          <!-- 左栏:封面 + 分类 + 画布抓取 -->
          <el-col :span="11">
            <el-form-item label="封面图" prop="coverUrl">
              <ImagesUpload v-model:url="formPackage.coverUrl" :width="320" :height="180" />
            </el-form-item>

            <el-form-item label="分类" prop="category">
              <div class="flex flex-wrap gap-2">
                <el-button
                  v-for="opt in CATEGORY_OPTIONS"
                  :key="opt.value"
                  :type="formPackage.category === opt.value ? 'success' : 'default'"
                  size="small"
                  @click="formPackage.category = opt.value"
                >
                  {{ opt.label }}
                </el-button>
              </div>
            </el-form-item>

            <el-form-item label="画布内容">
              <div style="width: 100%">
                <div class="flex items-center gap-2">
                  <el-input v-model="captureInput" placeholder="输入要抓取的画布 canvasId" clearable />
                  <el-button type="primary" :loading="captureLoading" @click="handleCapture">从画布抓取</el-button>
                </div>
                <div class="mt-2 text-xs" :class="formPackage.content ? 'text-emerald-600' : 'text-red-500'">
                  <template v-if="formPackage.content">
                    ✓ 已载入内容(来源: {{ formPackage.sourceCanvasId || '未知' }},{{ formPackage.content.length }} 字节)
                  </template>
                  <template v-else>
                    尚未载入画布内容,保存前必须抓取一次
                  </template>
                </div>
              </div>
            </el-form-item>
          </el-col>

          <!-- 右栏:名称 / 描述 / 标签 / 排序 / 状态 -->
          <el-col :span="13">
            <el-form-item label="模板名称" prop="title">
              <el-input v-model="formPackage.title" placeholder="如:文生图工作流" maxlength="64" show-word-limit />
            </el-form-item>

            <el-form-item label="简介" prop="description">
              <el-input v-model="formPackage.description" type="textarea" :rows="3" placeholder="一句话告诉用户这个模板能做什么" maxlength="120" show-word-limit />
            </el-form-item>

            <el-form-item label="标签">
              <el-input v-model="formPackage.tags" placeholder="多个标签用英文逗号分隔,如 新手,电商" />
            </el-form-item>

            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="排序权重">
                  <el-input-number v-model="formPackage.order" :min="0" :max="9999" />
                  <span class="ml-2 text-gray-500 text-xs">数值越大越靠前</span>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="上架状态">
                  <el-switch v-model="formPackage.status" :active-value="1" :inactive-value="0" active-text="上架" inactive-text="下架" />
                </el-form-item>
              </el-col>
            </el-row>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">{{ dialogButton }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>
