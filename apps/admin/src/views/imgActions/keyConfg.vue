<script lang="ts" setup>
import ConfigNumberInput from '@/components/ConfigNumberInput.vue'
import { onMounted, reactive, ref } from "vue"
import { ElMessage } from "element-plus"
import type { FormInstance, FormRules } from "element-plus"
import apiConfig from "@/api/modules/config"

const formInline = reactive({
  picWishKey: "",
  segmentationPrice: "",
  enhancePrice: "",
  colorizePrice: "",
  imgStylePrice: "",
  scalePrice: "",
  imgposterPrice: "",
  pic_integral_type: "mjDraw",
  aliPosterApiEndpoint: "",
  aliPosterApiKey: "",
})
const rules = ref<FormRules>({})
const formRef = ref<FormInstance>()

/**
 * @description 查询所有配置信息
 */
async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(formInline),
  })
  Object.assign(formInline, res.data)
}

/**
 * @description 更新配置信息
 */
function handlerUpdateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(formInline) })
        ElMessage.success("变更配置信息成功")
      } catch (error) {}
      queryAllconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

function fotmatSetting(settings: any) {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    }
  })
}

onMounted(() => {
  queryAllconfig()
})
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
            <el-form-item label="扣除积分类型">
              <WishIntegral v-model:model="formInline.pic_integral_type" />
            </el-form-item>
            <el-form-item label="key" prop="picWishKey">
              <div class="w-full">
                <el-input
                  v-model="formInline.picWishKey"
                  placeholder="请输入key"
                ></el-input>
              </div>
            </el-form-item>

            <el-form-item label="抠图" prop="segmentationPrice">
              <div class="w-[70%] rounded border p-4">
                <ConfigNumberInput
                  controls-position="right"
                  v-model="formInline.segmentationPrice"
                  placeholder="请输入key"
                ></ConfigNumberInput>
              </div>
            </el-form-item>
            <el-form-item label="图片放大" prop="scalePrice">
              <div class="w-[70%] rounded border p-4">
                <ConfigNumberInput
                  controls-position="right"
                  v-model="formInline.scalePrice"
                  placeholder="请输入key"
                ></ConfigNumberInput>
              </div>
            </el-form-item>

            <el-form-item label="图片修复" prop="enhancePrice">
              <div class="w-[70%] rounded border p-4">
                <ConfigNumberInput
                  controls-position="right"
                  v-model="formInline.enhancePrice"
                  placeholder="请输入key"
                ></ConfigNumberInput>
              </div>
            </el-form-item>

            <el-form-item label="图片上色" prop="colorizePrice">
              <div class="w-[70%] rounded border p-4">
                <ConfigNumberInput
                  controls-position="right"
                  v-model="formInline.colorizePrice"
                  placeholder="请输入key"
                ></ConfigNumberInput>
              </div>
            </el-form-item>

            <el-form-item label="风格迁移" prop="imgStylePrice">
              <div class="w-[70%] rounded border p-4">
                <ConfigNumberInput
                  controls-position="right"
                  v-model="formInline.imgStylePrice"
                  placeholder="请输入key"
                ></ConfigNumberInput>
              </div>
            </el-form-item>

            <el-form-item label="创意海报" prop="imgposterPrice">
              <div class="w-[70%] rounded border p-4">
                <ConfigNumberInput
                  controls-position="right"
                  v-model="formInline.imgposterPrice"
                  placeholder="请输入积分"
                ></ConfigNumberInput>
              </div>
            </el-form-item>

            <el-form-item label="阿里云海报生成API地址" prop="aliPosterApiEndpoint">
              <div class="w-[70%] rounded border p-4">
                <el-input
                  v-model="formInline.aliPosterApiEndpoint"
                  placeholder="请输入阿里云海报生成API地址"
                ></el-input>
              </div>
            </el-form-item>

            <el-form-item label="阿里云海报生成API Key" prop="aliPosterApiKey">
              <div class="w-[70%] rounded border p-4">
                <el-input
                  v-model="formInline.aliPosterApiKey"
                  placeholder="请输入阿里云海报生成API Key"
                ></el-input>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
