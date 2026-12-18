<route lang="yaml">
meta:
  title: 隐私协议设置
</route>

<script lang="ts" setup>
import { uploadEditorImages } from '@/api/upload'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import apiConfig from '@/api/modules/config'
import 'md-editor-v3/lib/style.css'
import useSettingsStore from '@/store/modules/settings'
import WishEditor from '@/components/WishEditor.vue'

const settingsStore = useSettingsStore()
const activeTab = ref('zh')
const formInline = reactive({
  privacyAgreement: '',
  privacyAgreement_en: '',
})

const theme = computed(() => {
  return settingsStore.settings.app.colorScheme
})

const rules = ref<FormRules>({
  privacyAgreement: [
    { required: false, trigger: 'blur', message: '请填写隐私协议具体信息' },
  ],
  privacyAgreement_en: [
    { required: false, trigger: 'blur', message: 'Please fill in the privacy policy' },
  ],
})
const formRef = ref<FormInstance>()

async function queryAllconfig() {
  const res = await apiConfig.queryNoticeConfig({
    keys: ['privacyAgreement', 'privacyAgreement_en'],
  })
  const { privacyAgreement, privacyAgreement_en } = res.data
  if (privacyAgreement) formInline.privacyAgreement = privacyAgreement
  if (privacyAgreement_en) formInline.privacyAgreement_en = privacyAgreement_en
}

function handlerUpdateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setNoticeConfig({ settings: fotmatSetting(formInline) })
        ElMessage.success('变更配置信息成功')
      }
      catch (error) {}
      queryAllconfig()
    }
    else {
      ElMessage.error('请填写完整信息')
    }
  })
}

const uploadUrl = ref(`${import.meta.env.VITE_APP_API_BASEURL}/upload/file`)

function fotmatSetting(settings: any) {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    }
  })
}

function onChange(val) {}


onMounted(() => {
  queryAllconfig()
})
</script>

<template>
  <div>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>隐私协议设置</b>
          <el-button class="button" text @click="handlerUpdateConfig">
            保存设置
          </el-button>
        </div>
      </template>
      <el-alert
        :closable="false"
        show-icon
        title="多语言说明"
        description="中文版和英文版协议独立编辑。系统会根据用户浏览器语言自动显示对应版本，如果没有配置则显示默认内容。"
        type="info"
        style="margin-bottom: 20px"
      />
      <el-tabs v-model="activeTab">
        <el-tab-pane label="中文版" name="zh">
          <el-form
            ref="formRef"
            :rules="rules"
            :model="formInline"
            label-width="120px"
          >
            <el-row>
              <el-col :span="24">
                <el-form-item label="隐私协议（中文）" prop="privacyAgreement">
                  <WishEditor v-model:html="formInline.privacyAgreement" />
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="English Version" name="en">
          <el-form
            ref="formRef"
            :rules="rules"
            :model="formInline"
            label-width="160px"
          >
            <el-row>
              <el-col :span="24">
                <el-form-item label="Privacy Policy (EN)" prop="privacyAgreement_en">
                  <WishEditor v-model:html="formInline.privacyAgreement_en" />
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>
