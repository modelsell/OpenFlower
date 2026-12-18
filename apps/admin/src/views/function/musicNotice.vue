<route lang="yaml">
meta:
  title: SUNO设置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";

import WishEditor from "@/components/WishEditor.vue";

import apiConfig from "@/api/modules/config";
import useSettingsStore from "@/store/modules/settings";

const settingsStore = useSettingsStore();
const formInline = reactive({
  sunoNoticeInfo: "", // 音乐公告
});
const rules = ref<FormRules>({});

const formRef = ref<FormInstance>();

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(formInline),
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
  <div>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>公告设置</b>
          <el-button class="button" text @click="handlerUpdateConfig">
            保存公告
          </el-button>
        </div>
      </template>
      <el-form
        ref="formRef"
        :rules="rules"
        :model="formInline"
        label-width="150px"
        label-position="top"
      >
        <h4>
          音乐模块公告（扣款提示）<el-tooltip
            class="box-item"
            effect="dark"
            placement="right"
          >
            <template #content>
              <div style="width: 600px">
                我们在音乐版本为你提供了一块区域用于展示你的公告内容、你可以填写md、html、富文本的方式插入此公告、告知用于使用当前模块的价格！
              </div>
            </template>
            <el-icon class="ml-3 cursor-pointer">
              <QuestionFilled />
            </el-icon>
          </el-tooltip>
        </h4>
        <el-row>
          <el-col :span="24">
            <el-form-item label="音乐公告信息" prop="sunoNoticeInfo">
              <!-- <MdEditor v-model="formInline.sunoNoticeInfo" style="min-height: 50vh;" :theme="theme" @on-change="onChange" @on-upload-img="onUploadImg" /> -->
              <WishEditor v-model:html="formInline.sunoNoticeInfo" />
              <!--              <Edit v-model="formInline.sunoNoticeInfo"/>-->
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
