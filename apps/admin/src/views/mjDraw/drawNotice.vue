<route lang="yaml">
meta:
  title: MJ设置
</route>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import axios from "axios";
import apiConfig from "@/api/modules/config";
import useSettingsStore from "@/store/modules/settings";
import WishEditor from "@/components/WishEditor.vue";

const settingsStore = useSettingsStore();
const formInline = reactive({
  // mjTimeoutMs: '', // 接口超时时间
  // mjProxy: '0',
  mjTimeoutMs: "", // 接口超时时间
  fastMjProxyUrl: "", // 快速通道链接
  fastMjProxyKey: "", // 快速通道key
  relaxMjProxyUrl: "", // 普通通道链接
  relaxMjProxyKey: "", // 普通通道key
  fastMjLimitCount: null, // 快速通道并发限制
  relaxMjLimitCount: null, // 普通通道并发限制
  mjProxyImgUrl: "", // 代理图片地址
  mjNotifyImgUrl: "", // 绘图通知地址
  mjNoticeInfo: "", // 绘图公告
  // mjNotSaveImg: '0',
  // mjUseBaiduFy: '0',
  // mjHideNotBlock: '0',
  // mjHideWorkIn: '0',
  mjChannel: "3", // 默认通道1快速2普通3默认
  aiFaceNoticeInfo: "", // 换脸公告
  blendNoticeInfo: "", // 混图公告
  dellDrawNoticeInfo: "", // 解析公告
});
const rules = ref<FormRules>({});

const formRef = ref<FormInstance>();

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: [
      "fastMjProxyUrl",
      "fastMjProxyKey",
      "relaxMjProxyUrl",
      "relaxMjProxyKey",
      "fastMjLimitCount",
      "relaxMjLimitCount",
      "mjProxyImgUrl",
      "mjNotifyImgUrl",
      "mjNoticeInfo",
      "mjChannel",
      "mjTimeoutMs",
      "aiFaceNoticeInfo",
      "blendNoticeInfo",
      "dellDrawNoticeInfo",
    ],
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
  <el-card>
    <template #header>
      <div class="flex justify-between">
        <b>解析公告设置</b>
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
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="解析公告" prop="dellDrawNoticeInfo">
            <WishEditor v-model:html="formInline.dellDrawNoticeInfo" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>
</template>
