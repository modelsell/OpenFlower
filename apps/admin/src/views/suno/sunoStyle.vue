<script setup lang="ts">
import { ref, reactive } from "vue";
import { sunoStyleApi } from "@/api/modules/sunoStyle";
import imageUpload from "@/components/ImageUpload/index.vue";
import { ElMessage, FormRules } from "element-plus";

const pageState = reactive({
  showModel: false,
});

const dataInfo = ref<Partial<Api.SunoStyle.Info>>({
  id: 0,
  name: "",
});

const tableData = ref<Api.SunoStyle.Info[]>([]);
const rules = ref<FormRules>({
  name: [
    {
      required: true,
      trigger: "blur",
      message: "请填写风格名",
    },
  ],
  word: [
    {
      required: true,
      trigger: "blur",
      message: "请填写风格对应单词",
    },
  ],
  image: [
    {
      required: true,
      trigger: "blur",
      message: "请上传风格封面",
    },
  ],
});

const getList = async () => {
  const rsp = await sunoStyleApi.list();
  tableData.value = rsp.data;
  console.log(rsp);
};

const onOk = async () => {
  if (dataInfo.value.id) {
    await sunoStyleApi.update(dataInfo.value);
  } else {
    await sunoStyleApi.add(dataInfo.value);
  }
  getList();
  pageState.showModel = false;
  ElMessage.success(`${dataInfo.value.id ? "编辑" : "新增"}成功`);
};

const Edit = (row: Api.SunoStyle.Info) => {
  dataInfo.value = { ...row };
  pageState.showModel = true;
};
const del = async (id: number) => {
  await sunoStyleApi.del(id);
  getList();
  ElMessage.success("删除成功");
};

onMounted(() => {
  getList();
});
const changShow = (is: boolean) => {
  pageState.showModel = is;
  dataInfo.value = {} as Api.SunoStyle.Info;
};
</script>
<template>
  <div class="flex flex-col">
    <!--  -->
    <div>
      <el-button @click="changShow(true)" type="primary">增加</el-button>
    </div>
    <el-table :data="tableData">
      <el-table-column prop="id" align="center" label="id" />
      <el-table-column label="风格名称" prop="name" align="center" />
      <el-table-column label="风格封面" prop="image" align="center">
        <template #default="scope">
          <img
            :src="scope.row.image"
            alt=""
            style="width: 100px; height: 100px"
          />
        </template>
      </el-table-column>
      <el-table-column label="对应单词" prop="word" align="center" />
      <!-- @vue-generic {Api.SunoStyle.Info} -->
      <el-table-column label="操作" prop="id" align="center">
        <template #default="{ row }">
          <el-button type="primary" size="small" @click="Edit(row)"
            >编辑</el-button
          >
          <el-popconfirm
            title="确认删除吗？"
            width="260"
            icon-color="red"
            @confirm="del(row.id)"
          >
            <template #reference>
              <el-button type="danger" size="small">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
    <el-dialog
      :title="dataInfo.id ? '编辑' : '新增'"
      v-model="pageState.showModel"
      width="30%"
    >
      <div class="flex flex-col">
        <el-form
          :model="dataInfo"
          ref="form"
          :rules="rules"
          label-width="150px"
          :inline="false"
        >
          <el-form-item label="风格名" prop="name">
            <el-input v-model="dataInfo.name"></el-input>
          </el-form-item>
          <el-form-item label="风格对应单词" prop="word">
            <el-input v-model="dataInfo.word"></el-input>
          </el-form-item>
          <el-form-item label="风格封面" prop="image">
            <imageUpload v-model:url="dataInfo.image" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <span>
          <el-button @click="pageState.showModel = false">取消</el-button>
          <el-button type="primary" @click="onOk">确认</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>
