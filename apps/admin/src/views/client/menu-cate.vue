<route lang="yaml">
meta:
  title: key列表
</route>

<script lang="ts" setup>
import { onMounted, reactive } from "vue";
import { ElMessage, FormRules, type FormInstance } from "element-plus";
import ApiChat from "@/api/modules/chat";
import { utcToShanghaiTime } from "@/utils/utcformatTime";
import { menuCateApi } from "@/api/modules/menuCate";
import ImagesUpload from "@/components/ImageUpload/index.vue";

import { WITHDRAW_STATUS_OPTIONS } from "@/constants/index";

const createStatus = ref<any>([]);
WITHDRAW_STATUS_OPTIONS.forEach((item) => {
  createStatus.value.push({
    label: item.label.replaceAll("绘制", ""),
    value: item.value,
  });
});

const loading = ref(false);

const tableData = ref<Api.MenuCategory[]>([]);

async function queryDrawList() {
  try {
    loading.value = true;
    const res = await menuCateApi.list();
    loading.value = false;
    const { rows, count } = res.data;
    // total.value = count;
    tableData.value = rows;
  } catch (error) {
    loading.value = false;
  }
}
const isShow = ref(false);
const cateRef = ref();
const cateForm = reactive<Partial<Api.MenuCategory>>({
  id: 0,
  name: "",
  sort: 0,
});
const cateRules = reactive({
  name: [{ required: true, message: "请输入分类名称", trigger: "blur" }],
  status: [{ required: true, message: "请选择状态", trigger: "blur" }],
  sort: [{ required: true, message: "请输入排序", trigger: "blur" }],
});
const onAdd = async () => {
  await cateRef.value.validate();
  if (cateForm.id) {
    await updateCate({
      id: cateForm.id,
      name: cateForm.name,
      sort: cateForm.sort,
    });
  } else {
    await menuCateApi.add({
      name: cateForm.name,
      sort: cateForm.sort,
    });
    ElMessage.success("添加成功");
    queryDrawList();
  }
  clearForm();
};
const clearForm = () => {
  isShow.value = false;
  cateForm.name = "";
  cateForm.sort = 0;
  cateForm.id = 0;
};
const actionUrl = import.meta.env.VITE_APP_API_BASEURL + "/upload/file";
const updateCate = async (row: Partial<Api.MenuCategory>) => {
  await menuCateApi.update({
    ...row,
  });
  ElMessage.success("更新成功");
  queryDrawList();
};
const changeStatus = async (row: Api.MenuCategory) => {
  await updateCate({
    ...row,
    // status: !row.status as any,
  });
};
const editAc = (row: Api.MenuCategory) => {
  cateForm.name = row.name;
  cateForm.sort = row.sort;
  cateForm.id = row.id;
  isShow.value = true;
};
const delAc = async (row: Api.MenuCategory) => {
  await menuCateApi.del(row.id);
  ElMessage.success("删除成功");
  queryDrawList();
};
onMounted(() => {
  queryDrawList();
});
</script>

<template>
  <div>
    <page-main style="width: 100%" class="flex flex-col gap-2">
      <div>
        <el-button type="primary" @click="isShow = true">新增</el-button>
        <el-dialog
          :title="cateForm.id ? '编辑' : '新增'"
          v-model="isShow"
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
            <!-- <el-form-item label="状态" prop="status">
              <el-switch
                v-model="cateForm.status"
                :active-value="1"
                :inactive-value="0"
              >
              </el-switch>
            </el-form-item> -->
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
        ></el-table-column>
        <el-table-column
          prop="sort"
          align="center"
          label="排序"
        ></el-table-column>
        <!-- @vue-generic {Api.MenuCategory} -->
        <el-table-column prop="userInfo" align="center" label="操作">
          <template #default="scope">
            <el-button type="primary" @click="editAc(scope.row)"
              >编辑</el-button
            >

            <el-popconfirm title="确认删除吗?" @confirm="delAc(scope.row)">
              <template #reference>
                <el-button type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </page-main>
  </div>
</template>
