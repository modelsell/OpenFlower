<route lang="yaml">
meta:
  title: GPTS配置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import apiConfig from "@/api/modules/config";

const formInline = reactive({
  aiToolsStatus: "",
  inviteImgUrl: "",
  customButton1: "",
  customButton1Url: "",
  customButton1Icon: "",
  customButton2: "",
  customButton2Url: "",
  customButton2Icon: "",
  customButton3: "",
  customButton3Url: "",
  customButton3Icon: "",
  homepageTitleInfo: "",
  homepageTitleInfoDesc: "",
  inviteImgDetailUrl: "",
  inviteDetailDocUrl: "",
  invite2ImgDetailUrl: "",
  invite2DetailDocUrl: "",
  midjourneyTutorialUrl: "",
  midjourneyVideoUrl: "",
  downStatus: "",
  downUrl: "",
  contactStatus: "",
  contactUrl: "",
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
  <div class="p-4 styleConfig">
    <el-card>
      <template #header>
        <div class="flex justify-between">
          <b>其他高级配置</b>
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
      <h5>顶部菜单配置</h5>
      <el-divider />
      <el-form-item label="工具箱是否显示" prop="">
          <el-switch
            v-model="formInline.aiToolsStatus"
            :active-value="'1'"
            :inactive-value="'0'"
          >
          </el-switch>
        </el-form-item>
        <el-form-item label="邀请活动图片地址" prop="">
          <el-input v-model="formInline.inviteImgUrl" clearable />
        </el-form-item>
        <el-form-item label="顶部下载入口控制" prop="">
          <el-switch
            v-model="formInline.downStatus"
            :active-value="'1'"
            :inactive-value="'0'"
          >
          </el-switch>
        </el-form-item>


        <el-form-item label="pc下载链接" prop="">
          <el-input v-model="formInline.downUrl" clearable />
        </el-form-item>

        <el-form-item label="联系客服控制" prop="">
          <el-switch
            v-model= "formInline.contactStatus"
            :active-value="'1'"
            :inactive-value="'0'"
          >
          </el-switch>
        </el-form-item>
        <el-form-item label="联系客服链接" prop="">
          <el-input v-model="formInline.contactUrl" clearable />
        </el-form-item>

        <el-form-item label="自定义按钮1" prop="">
          <el-input
          v-model="formInline.customButton1"
          placeholder="按钮名称"
          clearable
        />
        </el-form-item>

        <el-form-item label="自定义按钮1图标" prop="">
          <el-input
            v-model="formInline.customButton1Icon"
            placeholder="material-symbols:cloud-download"
            clearable
          />
        </el-form-item>

        <el-form-item label="自定义按钮1链接" prop="">
          <el-input
            v-model="formInline.customButton1Url"
            placeholder="按钮跳转链接"
            clearable
          />
        </el-form-item>

        <el-form-item label="自定义按钮2" prop="">
          <el-input
              v-model="formInline.customButton2"
              placeholder="按钮名称"
             clearable
          />
        </el-form-item>
        <el-form-item label="自定义按钮2图标" prop="">
          <el-input
            v-model="formInline.customButton2Icon"
            placeholder="material-symbols:cloud-download"
            clearable
          />
        </el-form-item>

        <el-form-item label="自定义按钮2链接" prop="">
          <el-input
            v-model="formInline.customButton2Url"
            placeholder="按钮跳转链接"
            clearable
            />
        </el-form-item>

        <el-form-item label="自定义按钮3" prop="">
          <el-input
            v-model="formInline.customButton3"
            placeholder="按钮名称"
            clearable
          />
        </el-form-item>

        <el-form-item label="自定义按钮3图标" prop="">
          <el-input
            v-model="formInline.customButton3Icon"
            placeholder="material-symbols:cloud-download"
            clearable
            />
        </el-form-item>

        <el-form-item label="自定义按钮3链接" prop="">
          <el-input
            v-model="formInline.customButton3Url"
            placeholder="按钮跳转链接"
            clearable
          />
        </el-form-item>

        <h5>首页内容配置</h5>
        <el-divider />
        <el-form-item label="首页推荐语" prop="">
          <el-input
            v-model="formInline.homepageTitleInfo"
            placeholder="聚合全球顶级AI，一站式创意平台"
            clearable
          />
        </el-form-item>

        <el-form-item label="首页推荐语描述" prop="">
          <el-input
            v-model="formInline.homepageTitleInfoDesc"
            placeholder="低至0.41元/天，体验全球优质 AI，支持内容创作、文案、问答、图像生成、视频生成、音乐生成和自定义 AI 应用"
            clearable
          />
        </el-form-item>

      <el-divider />

      <h5>邀请活动配置</h5>
        <el-divider />
        <el-form-item label="自定义图片1" prop="">
          <el-input
            v-model="formInline.inviteImgDetailUrl"
            placeholder="种草图片地址"
            clearable
          />
        </el-form-item>

        <el-form-item label="种草邀请文档地址" prop="">
          <el-input
            v-model="formInline.inviteDetailDocUrl"
            placeholder="种草邀请文档地址"
            clearable
          />
        </el-form-item>

        <el-form-item label="自定义图片2" prop="">
          <el-input
            v-model="formInline.invite2ImgDetailUrl"
            placeholder="合伙人图片地址"
            clearable
          />
        </el-form-item>

        <el-form-item label="合伙人文档地址" prop="">
          <el-input
            v-model="formInline.invite2DetailDocUrl"
            placeholder="合伙人文档地址"
            clearable
          />
        </el-form-item>

      <el-divider />

      <h5>绘图教程配置</h5>
        <el-divider />


        <el-form-item label="入门教程地址" prop="">
          <el-input
            v-model="formInline.midjourneyTutorialUrl"
            placeholder="入门教程地址：https://docs.example.com/tutorial"
            clearable
          />
        </el-form-item>


        <el-form-item label="视频教程地址" prop="">
          <el-input
            v-model="formInline.midjourneyVideoUrl"
            placeholder="https://cdn.example.com/tutorial.mp4"
            clearable
          />
        </el-form-item>

      <el-divider />

      </el-form>
    </el-card>
  </div>
</template>
<style lang="less">
.styleConfig {
  .el-color-picker {
    width: 100% !important;
    .el-color-picker__trigger {
      width: 100% !important;
    }
  }
}
</style>
