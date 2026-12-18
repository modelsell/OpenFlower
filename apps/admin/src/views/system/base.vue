<route lang="yaml">
meta:
  title: 基础设置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import apiConfig from '@/api/modules/config'

const formInline = reactive({
  baiduCode: '',
  baiduSiteId: '',
  baiduToken: '',
  defaultUserConcurrencyLimit: '',
})
const rules = ref<FormRules>({})
const formRef = ref<FormInstance>()

async function queryAllconfig() {
  const res = await apiConfig.queryConfig({ keys: ['baiduCode', 'baiduSiteId', 'baiduToken', 'defaultUserConcurrencyLimit'] })
  Object.assign(formInline, res.data)
}

function handlerUpdateConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(formInline) })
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
  <div>
    <page-main>
      <el-alert :closable="false" show-icon title="基础设置说明" description="需要启用访问统计时，请填写本站的百度统计跟踪 ID。留空时不加载统计脚本。" type="info" />
    </page-main>
    <el-card style="margin: 20px;">
      <template #header>
        <div class="flex justify-between">
          <b>系统基础设置</b>
          <el-button class="button" text @click="handlerUpdateConfig">
            保存设置
          </el-button>
        </div>
      </template>
      <el-form ref="formRef" :rules="rules" :model="formInline" label-width="120px">
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="百度统计siteId" prop="baiduSiteId">
              <el-input v-model="formInline.baiduSiteId" placeholder="请填写百度site_id、不会请查看部署文档！" clearable />
            </el-form-item>
          </el-col>
      </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="默认用户任务并发上限" prop="defaultUserConcurrencyLimit">
              <el-input v-model="formInline.defaultUserConcurrencyLimit" placeholder="0或空表示使用系统内置默认(当前2)" clearable />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="百度统计token" prop="baiduToken">
              <el-input v-model="formInline.baiduToken" placeholder="请填写百度access_token、不会请查看部署文档！" clearable />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="百度统计跟踪 ID" prop="baiduCode">
              <el-input v-model="formInline.baiduCode" placeholder="填写本站的 32 位跟踪 ID，或保留已有百度统计配置" type="textarea" :rows="3" clearable />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
