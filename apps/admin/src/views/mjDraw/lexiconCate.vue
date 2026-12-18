<route lang="yaml">
meta:
  title: key列表
</route>

<script lang="ts" setup>
import { onMounted, reactive } from 'vue'
import { ElMessage, type FormInstance } from 'element-plus'
import ApiChat from '@/api/modules/chat'
import LexiconApi from '@/api/modules/lexicon'

import { WITHDRAW_STATUS_OPTIONS } from '@/constants/index'

const createStatus = ref<any>([])
WITHDRAW_STATUS_OPTIONS.forEach((item) => {
  createStatus.value.push({
    label: item.label.replaceAll('绘制', ''),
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

const tableData = ref<Tp.LexiconCate[]>([])

async function queryDrawList() {
  try {
    loading.value = true
    const res = await LexiconApi.getCateList()
    loading.value = false
    // const { rows, count } = res.data;
    // total.value = count;
    tableData.value = res.data
  }
  catch (error) {
    loading.value = false
  }
}

function handlerReset(formEl: FormInstance | undefined) {
  formEl?.resetFields()
  queryDrawList()
}

async function recommendDrawImg(id: number) {
  const res = await ApiChat.recMjDrawImg({ id })
  ElMessage.success(res.data)
  queryDrawList()
}

async function handleDelChatLog(id: number) {
  const res = await ApiChat.delChatLog({ id })
  ElMessage.success(res.data)
  queryDrawList()
}
const isShow = ref(false)
const cateRef = ref()
const cateForm = reactive({
  id: 0,
  name: '',
  status: false,
  sort: 0,
})
const cateRules = reactive({
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'blur' }],
  sort: [{ required: true, message: '请输入排序', trigger: 'blur' }],
})
async function onAdd() {
  await cateRef.value.validate()
  if (cateForm.id) {
    await updateCate({
      id: cateForm.id,
      name: cateForm.name,
      status: cateForm.status ? 1 : 0,
      sort: cateForm.sort,
    })
    return
  }
  LexiconApi.addCate({
    name: cateForm.name,
    status: cateForm.status ? 1 : 0,
    sort: cateForm.sort,
  })
  ElMessage.success('添加成功')
  queryDrawList()
  clearForm()
}
function clearForm() {
  isShow.value = false
  cateForm.name = ''
  cateForm.status = false
  cateForm.sort = 0
}
async function updateCate(row: Partial<Tp.LexiconCate>) {
  await LexiconApi.updateCate(row)
  ElMessage.success('更新成功')
  queryDrawList()
}
async function changeStatus(row: Tp.LexiconCate) {
  row.status = row.status ? 0 : 1
  await updateCate(row)
}
function editAc(row: Tp.LexiconCate) {
  cateForm.name = row.name
  cateForm.status = row.status === 1
  cateForm.sort = row.sort
  cateForm.id = row.id
  isShow.value = true
}
async function delAc(row: Tp.LexiconCate) {
  await LexiconApi.delCate(row.id)
  ElMessage.success('删除成功')
  queryDrawList()
}
onMounted(() => {
  queryDrawList()
})
</script>

<template>
  <div>
    <page-main style="width: 100%" class="flex flex-col gap-2">
      <div>
        <el-button type="primary" @click="isShow = true">
          新增
        </el-button>
        <el-dialog
          v-model="isShow"
          :title="cateForm.id ? '编辑' : '新增'"
          width="30%"
          :before-close="clearForm"
        >
          <el-form
            ref="cateRef"
            :model="cateForm"
            :rules="cateRules"
            label-width="auto"
            style="max-width: 600px"
          >
            <el-form-item label="分类名称" prop="name">
              <el-input v-model="cateForm.name" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-switch
                v-model="cateForm.status"
                :active-value="1"
                :inactive-value="0"
              />
            </el-form-item>
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="cateForm.sort" />
            </el-form-item>
          </el-form>
          <template #footer>
            <span>
              <el-button @click="isShow = false">取消</el-button>
              <el-button type="primary" @click="onAdd">确认</el-button>
            </span>
          </template>
        </el-dialog>
      </div>
      <el-table
        v-loading="loading"
        border
        :data="tableData"
        style="width: 100%"
        size="large"
      >
        <el-table-column prop="id" align="center" label="ID" width="70" />
        <el-table-column
          prop="name"
          align="center"
          label="分类名称"
        />
        <!-- @vue-generic {Tp.LexiconCate} -->
        <el-table-column prop="status" align="center" label="状态">
          <template #default="scope">
            <el-switch
              v-model="scope.row.status"
              :active-value="1"
              :inactive-value="0"
              @click="changeStatus(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column
          prop="sort"
          align="center"
          label="排序"
        />
        <!-- @vue-generic {Tp.LexiconCate} -->
        <el-table-column prop="userInfo" align="center" label="操作">
          <template #default="scope">
            <el-button type="primary" @click="editAc(scope.row)">
              编辑
            </el-button>

            <el-popconfirm title="确认删除吗?" @confirm="delAc(scope.row)">
              <template #reference>
                <el-button type="danger">
                  删除
                </el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </page-main>
  </div>
</template>
