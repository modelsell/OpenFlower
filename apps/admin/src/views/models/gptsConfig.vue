<route lang="yaml">
meta:
  title: GPTS配置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue";
import { ElMessage, type UploadProps } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import apiConfig from "@/api/modules/config";

const formInline = reactive({
  gptsKey: "",
  gptsRealyAddress: "",
});
const rules = ref<FormRules>({
  gptsKey: [
    {
      required: true,
      message: "请填写GptsKey",
      trigger: "blur",
    },
  ],
  gptsRealyAddress: [
    {
      required: true,
      validator: (rule, value, callback) => {
        console.log("value", !value);
        if (!value) {
          return callback(new Error("请填写中转地址"));
        }
        //断是否是网址
        if (
          !/^http(s)?:\/\/(([\w-]+\.)+[\w-]+|((25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(25[0-5]|2[0-4]\d|[01]?\d\d?))(:\d+)?(\/[\w- ./?%&=]*)?$/.test(
            value
          )
        ) {
          return callback(new Error("请输入正确的中转地址"));
        }
        callback();
      },
    },
  ],
});
const formRef = ref<FormInstance>();

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: ["gptsKey", "gptsRealyAddress"],
  });
  Object.assign(formInline, res.data);
}

function handlerUpdateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(formInline) });
        ElMessage.success("变更配置信息成功");
      } catch (error) {}
      queryAllconfig();
    } else {
      ElMessage.error("请填写完整信息");
    }
  });
}

function fotmatSetting(settings: any) {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    };
  });
}

onMounted(() => {
  queryAllconfig();
});
</script>

<template>
  <el-card style="margin: 20px">
    <template #header>
      <div class="flex justify-between">
        <b>GPTS配置</b>
        <el-button class="button" text @click="handlerUpdateConfig">
          保存设置
        </el-button>
      </div>
    </template>
    <el-form
      ref="formRef"
      :rules="rules"
      :model="formInline"
      label-width="150px"
    >
      <el-row>
        <el-col :xs="24" :md="24" :lg="24" :xl="24">
          <el-form-item label="Gpts中转地址" prop="gptsRealyAddress">
            <el-input
              v-model="formInline.gptsRealyAddress"
              placeholder="请输入Gpts中转地址"
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :md="24" :lg="24" :xl="24">
          <el-form-item label="GptsKey" prop="gptsKey">
            <el-input
              v-model="formInline.gptsKey"
              placeholder="请输入GptsKey"
              clearable
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>
</template>
