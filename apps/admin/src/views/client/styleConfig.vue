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
  // 站点主色调
  primaryColor: "",
  // 站点主次色调
  primarySecondColor: "",
  // 站点主色调(暗黑模式)
  primaryDarkColor: "",
  // 站点主色调Hover
  primaryHoverColor: "",
  // 站点主色调Pressed
  primaryPressedColor: "",
  // 站点主色调Suppl
  primarySupplColor: "",
  // 全局盒子圆角
  globalBoxRadius: 8,
  // 全局自定义css
  globalCustomCss: "",
  //logo 左侧展示
  LogoSiderBarStatus: false,
    //左侧菜单展示
  SiderBarStatus: false,

});
const rules = ref<FormRules>({
  primaryColor: [
    { required: true, message: "请输入站点主色调", trigger: "blur" },
  ],
  primarySecondColor: [
    { required: true, message: "请输入站点主次色调", trigger: "blur" },
  ],
  primaryDarkColor: [
    { required: true, message: "请输入站点主色调(暗黑模式)", trigger: "blur" },
  ],
  primaryHoverColor: [
    { required: true, message: "请输入站点主色调Hover", trigger: "blur" },
  ],
  primaryPressedColor: [
    { required: true, message: "请输入站点主色调Pressed", trigger: "blur" },
  ],
  primarySupplColor: [
    { required: true, message: "请输入站点主色调Suppl", trigger: "blur" },
  ],
  globalBoxRadius: [
    { required: true, message: "请输入全局盒子圆角", trigger: "blur" },
  ],
});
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
          <b>样式配置</b>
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
            <el-form-item label="站点主色调" prop="primaryColor">
              <div class="w-full">
                <el-color-picker
                  v-model="formInline.primaryColor"
                  :style="[
                    {
                      width: '100%',
                    },
                  ]"
                />
              </div>
            </el-form-item>
            <el-form-item label="站点主次色调" prop="primarySecondColor">
              <div class="w-full">
                <el-color-picker
                  v-model="formInline.primarySecondColor"
                  :style="[
                    {
                      width: '100%',
                    },
                  ]"
                />
              </div>
            </el-form-item>
            <el-form-item label="站点主色调(暗黑模式)" prop="primaryDarkColor">
              <div class="w-full">
                <el-color-picker
                  v-model="formInline.primaryDarkColor"
                  :style="[
                    {
                      width: '100%',
                    },
                  ]"
                />
              </div>
            </el-form-item>
            <el-form-item label="站点主色调Hover" prop="primaryHoverColor">
              <div class="w-full">
                <el-color-picker
                  v-model="formInline.primaryHoverColor"
                  :style="[
                    {
                      width: '100%',
                    },
                  ]"
                />
              </div>
            </el-form-item>
            <el-form-item label="站点主色调Pressed" prop="primaryPressedColor">
              <div class="w-full">
                <el-color-picker
                  v-model="formInline.primaryPressedColor"
                  :style="[
                    {
                      width: '100%',
                    },
                  ]"
                />
              </div>
            </el-form-item>
            <el-form-item label="站点主色调Suppl" prop="primarySupplColor">
              <div class="w-full">
                <el-color-picker
                  v-model="formInline.primarySupplColor"
                  :style="[
                    {
                      width: '100%',
                    },
                  ]"
                />
              </div>
            </el-form-item>
            <el-form-item label="全局盒子圆角" prop="globalBoxRadius">
              <div class="w-full">
                <el-input-number
                  v-model="formInline.globalBoxRadius"
                  placeholder="请输入圆角"
                  clearable
                ></el-input-number>
              </div>
            </el-form-item>
            <el-form-item label="全局自定义css" prop="globalCustomCss">
              <div class="w-full">
                <el-input
                  type="textarea"
                  v-model="formInline.globalCustomCss"
                  placeholder="请输入自定义css"
                  clearable
                ></el-input>
              </div>
            </el-form-item>
          </el-col>
        </el-row>

        <h5>菜单配置</h5>
        <el-divider />

        <el-form-item label="logo左侧展示" prop="">
          <el-switch
            v-model="formInline.LogoSiderBarStatus"
            :active-value="'1'"
            :inactive-value="'0'"
          >
          </el-switch>
        </el-form-item>
          <el-form-item label="左侧菜单展示" prop="SiderBarStatus">
          <el-switch
            v-model="formInline.SiderBarStatus"
            :active-value="'1'"
            :inactive-value="'0'"
          >
          </el-switch>
        </el-form-item>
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
