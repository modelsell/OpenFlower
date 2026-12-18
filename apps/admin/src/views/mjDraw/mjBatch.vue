<script lang="ts" setup>
import { uploadEditorImages } from '@/api/upload'
import { computed, onMounted, reactive, ref } from "vue"
import { ElMessage } from "element-plus"
import type { FormInstance, FormRules } from "element-plus"
import apiConfig from "@/api/modules/config"
import useSettingsStore from "@/store/modules/settings"
import WishEditor from "@/components/WishEditor.vue"

const settingsStore = useSettingsStore()
const formInline = reactive({
  mjBatchApiUrl: "", // 批量生图接口地址
  mjBatchApiKey: "", // 批量生图接口秘钥
  mjBatchIntegralType: "mjDraw", // 批量生图积分类型
  mjBatchFastCost: 2, // 快速通道单次任务费用
  mjBatchRelaxCost: 1, // 普通通道单次任务费用
  mjBatchMaxTasks: 10, // 限制最大提交数量
  mjBatchFcPublicUrl: "", // 阿里云函数公网访问地址
})
const rules = ref<FormRules>({
  mjBatchApiUrl: [
    { required: true, message: "请输入批量生图接口地址", trigger: "blur" }
  ],
  mjBatchApiKey: [
    { required: true, message: "请输入批量生图接口秘钥", trigger: "blur" }
  ],
  mjBatchMaxTasks: [
    { required: true, message: "请输入最大提交数量限制", trigger: "blur" }
  ],
  mjBatchFastCost: [
    { required: true, message: "请输入快速通道费用", trigger: "blur" }
  ],
  mjBatchRelaxCost: [
    { required: true, message: "请输入普通通道费用", trigger: "blur" }
  ],
  mjBatchFcPublicUrl: [
    { required: true, message: "请输入函数公网访问地址", trigger: "blur" }
  ]
})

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
const theme = computed(() => {
  return settingsStore.settings.app.colorScheme
})

function onChange(val) {}
const uploadUrl = ref(`${import.meta.env.VITE_APP_API_BASEURL}/upload/file`)


onMounted(() => {
  queryAllconfig()
})
</script>

<template>
  <div>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>批量生图配置</b>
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
            <el-form-item
              label="批量生图接口地址"
              prop="mjBatchApiUrl"
              label-width="150"
            >
              <el-input
                v-model="formInline.mjBatchApiUrl"
                placeholder="请输入批量生图接口地址"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="接口秘钥"
              prop="mjBatchApiKey"
              label-width="150"
            >
              <el-input
                v-model="formInline.mjBatchApiKey"
                placeholder="请输入批量生图接口秘钥"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="扣除积分类型">
              <WishIntegral v-model:model="formInline.mjBatchIntegralType" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="快速通道费用"
              prop="mjBatchFastCost"
              label-width="150"
            >
              <el-input-number
                v-model="formInline.mjBatchFastCost"
                :min="1"
                placeholder="请输入快速通道单次任务积分费用"
              >
                <template #suffix>积分/次</template>
              </el-input-number>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="普通通道费用"
              prop="mjBatchRelaxCost"
              label-width="150"
            >
              <el-input-number
                v-model="formInline.mjBatchRelaxCost"
                :min="1"
                placeholder="请输入普通通道单次任务积分费用"
              >
                <template #suffix>积分/次</template>
              </el-input-number>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="最大提交数量"
              prop="mjBatchMaxTasks"
              label-width="150"
            >
              <el-input-number
                v-model="formInline.mjBatchMaxTasks"
                :min="1"
                placeholder="请输入最大允许提交数量"
              />
            </el-form-item>
          </el-col>
        </el-row>


        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="函数公网地址"
              prop="mjBatchFcPublicUrl"
              label-width="150"
            >
              <el-input
                v-model="formInline.mjBatchFcPublicUrl"
                placeholder="请输入阿里云函数公网访问地址，例如: https://xxx.fcapp.run"
                clearable
              >
                <template #append>
                  <el-tooltip
                    content="阿里云函数计算自定义域名或公网访问地址"
                    placement="top"
                  >
                    <el-icon><QuestionFilled /></el-icon>
                  </el-tooltip>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
