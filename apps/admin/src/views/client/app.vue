<route lang="yaml">
meta:
  title: 显示设置
</route>

<script lang="ts" setup>
import { uploadEditorImages } from '@/api/upload'
import { MdEditor } from "md-editor-v3";
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";

import type { FormInstance, FormRules } from "element-plus";
import useSettingsStore from "@/store/modules/settings";
import apiConfig from "@/api/modules/config";
import "md-editor-v3/lib/style.css";
import WishEditor from "@/components/WishEditor.vue";
const settingsStore = useSettingsStore();

const formInline = reactive({
  appNoticeInfo: "",
});

const rules = ref<FormRules>({
  appMenuHeaderTips: [
    { required: true, trigger: "blur", message: "填写应用市场的提示语" },
  ],
  appMenuHeaderBgUrl: [
    {
      required: true,
      trigger: "blur",
      message: "请填写应用市场头部背景图地址",
    },
  ],
});

const formRef = ref<FormInstance>();

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({ keys: ["appNoticeInfo"] });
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

const theme = computed(() => {
  return settingsStore.settings.app.colorScheme;
});

function onChange(val) {}

const uploadUrl = ref(`${import.meta.env.VITE_APP_API_BASEURL}/upload/file`);



onMounted(() => {
  queryAllconfig();
});
</script>

<template>
  <div>
    <page-main>
      <el-alert
        :closable="false"
        show-icon
        title="客户端UI设置"
        description="对于用户端各个模块的显隐控制、具体显示部分参考提示！app"
        type="success"
      />
    </page-main>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>客户端显示设置</b>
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
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="套餐公告" prop="appNoticeInfo">
              <!-- <MdEditor
                v-model="formInline.appNoticeInfo"
                style="min-height: 50vh"
                :theme="theme"
                @on-change="onChange"
                @on-upload-img="uploadEditorImages"
              /> -->
              <WishEditor v-model:html="formInline.appNoticeInfo" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
