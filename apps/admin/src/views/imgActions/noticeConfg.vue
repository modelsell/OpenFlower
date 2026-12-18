<route lang="yaml">
meta:
  title: GPTS配置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import apiConfig from "@/api/modules/config";
import WishEditor from "@/components/WishEditor.vue";

const formInline = reactive({
  segmentationNotice: "",
  scaleNotice: "",
});
const rules = ref<FormRules>({});
const formRef = ref<FormInstance>();

/**
 * @description 查询所有配置信息
 */
async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(formInline),
  });
  Object.assign(formInline, res.data);
}

/**
 * @description 更新配置信息
 */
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
          <b>工具箱key配置</b>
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
            <el-form-item label="抠图公告" prop="segmentationNotice">
              <WishEditor v-model:html="formInline.segmentationNotice" />
            </el-form-item>
            <el-form-item label="图片修复公告" prop="scaleNotice">
              <WishEditor v-model:html="formInline.scaleNotice" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
