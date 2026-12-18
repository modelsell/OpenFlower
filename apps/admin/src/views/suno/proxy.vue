<route lang="yaml">
meta:
  title: SUNO设置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue"
import { ElMessage } from "element-plus"
import type { FormInstance, FormRules } from "element-plus"

import WishEditor from "@/components/WishEditor.vue"

import apiConfig from "@/api/modules/config"
import useSettingsStore from "@/store/modules/settings"
import WishIntegral from "@/components/WishIntegral.vue"

const settingsStore = useSettingsStore()
const formInline = reactive({
  sunoProxyUrl: "", //   中转url
  sunoProxyKey: "", //  中转key
  sunoPrice: "", //  音乐消耗积分
  sunoMode: "custom", //类型
  suno_integral_type: "mjDraw", //积分类型
})
const rules = ref<FormRules>({})

const formRef = ref<FormInstance>()

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(formInline),
  })
  Object.assign(formInline, res.data)
}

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

watchEffect(() => {
  const { sunoMode } = formInline
  if (sunoMode == "yifeng") {
    formInline.sunoProxyUrl = "https://api.ephone.ai"
  } else {
    // formInline.sunoProxyUrl = 'https://api.gptnb.ai';
  }
})
</script>

<template>
  <div>
    <el-card>
      <template #header>
        <div class="flex justify-between">
          <b>SUNO参数设置</b>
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
        label-position="top"
      >
        <el-col :xs="24" :md="20" :lg="15" :xl="12">
          <el-form-item label="扣除积分类型">
            <WishIntegral v-model:model="formInline.suno_integral_type" />
          </el-form-item>
          <el-form-item
            label="API平台"
            prop="fastsunoProxyKey"
            label-width="150"
          >
            <div class="flex flex-col">
              <div class="flex">
                <el-radio-group v-model="formInline.sunoMode">
                  <el-radio :value="'custom'">聚好用AI</el-radio>
                </el-radio-group>
              </div>
              <span class="text-gray-400 text-[12px]"
                >API服务均由第三方提供，请自行甄别选择，本程序不做任何担保，有疑问请联系对应平台客服，请遵守对应AI平台的使用条款及版权说明！</span
              >
            </div>
          </el-form-item>
          <el-form-item
            label="API平台"
            prop="sunoProxyUrl"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input
                v-model="formInline.sunoProxyUrl"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
            </div>
          </el-form-item>
          <el-form-item
            label="API平台密钥"
            prop="sunoProxyKey"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input
                v-model="formInline.sunoProxyKey"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
              <span class="text-gray-400 text-[12px]"
                >请填入选中渠道平台提供的平台密钥，若请求授权标识含有Bearer等前缀请务必一并组装填入</span
              >
            </div>
          </el-form-item>
          <el-form-item
            label="单次生成扣除积分"
            prop="sunoPrice"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input-number
                v-model="formInline.sunoPrice"
                controls-position="right"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
              <span class="text-gray-400 text-[12px]">为0时则不扣除</span>
            </div>
          </el-form-item>
          <!-- <el-form-item
            label="每个用户最大进行中的任务数"
            prop="fastsunoProxyKey"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input-number
                controls-position="right"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
              <span class="text-gray-400">为0则不限制</span>
            </div>
          </el-form-item> -->
          <!-- <el-form-item
            label="自定义Suno生成结果资源代理域"
            prop="fastsunoProxyKey"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input
                v-model="formInline.sunoProxyKey"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
              <span class="text-gray-400"
                >若您的平台无法连接上游，请白行配置反向代理，默认为https://cdn1.sunp.ai</span
              >
            </div>
          </el-form-item> -->
          <!-- <el-form-item
            label="API请求生成超时时间"
            prop="fastsunoProxyKey"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input-number
                controls-position="right"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
              <span class="text-gray-400"
                >当任务生成超过时间后，会主动标记为失败任务</span
              >
            </div>
          </el-form-item> -->
        </el-col>
      </el-form>
    </el-card>
  </div>
</template>
<style scoped>
code {
  background-color: (#fff);
  color: #fb4787;
  font-size: 0.775em;
  padding: 3px 6px;
  border-radius: 4px;
  margin: 1px 2px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.224);
}
</style>
