<route lang="yaml">
meta:
  title: GPTS配置
  </route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import apiConfig from '@/api/modules/config'

const formInline = reactive({
  // replicate_timeout: "", // 超时时间
  // replicate_url: "", //     链接
  tripo3d_notice: '', // 公告
  tripo3dToken: '', // Token
  tripo3dUrl: '', // 链接
  tripo3d_integral_type: 'mjDraw', // 积分类型
  tripo3dPrice: 0, // 积分
  tripo3dStatus: '0',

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
  <el-card>
    <template #header>
      <div class="flex justify-end">
        <el-button class="button" text @click="handlerUpdateConfig">
          保存设置
        </el-button>
      </div>
    </template>

    <el-form
      ref="formRef"
      label-position="top"
      :rules="rules"
      :model="formInline"
    >
      <el-form-item label="状态" label-width="150">
        <el-switch
          v-model="formInline.tripo3dStatus"
          active-value="1"
          inactive-value="0"
        />
      </el-form-item>
      <el-row>
        <el-col :xs="24" :md="20" :lg="15" :xl="12">
          <el-form-item label="扣除积分类型">
            <WishIntegral v-model:model="formInline.tripo3d_integral_type" />
          </el-form-item>
          <el-form-item label="tripo平台API地址" prop="picWishKey">
            <div class="w-full">
              <el-input
                v-model="formInline.tripo3dUrl"
                placeholder="请输入"
              />
            </div>
          </el-form-item>
          <el-form-item label="tripo平台KEY值" prop="picWishKey">
            <div class="w-full">
              <el-input
                v-model="formInline.tripo3dToken"
                placeholder="请输入"
              />
              <span class="text-gray-400 text-[12px]">请前往
                <a
                  href="https://www.tripo3d.ai/"
                  class="text-[--el-color-primary]"
                >tripo</a>
                官网申请</span>
            </div>
          </el-form-item>
          <el-form-item
            label="消费积分"
            prop="imgFluxPrice"
            label-width="150"
          >
            <div class="flex flex-col">
              <el-input-number
                v-model="formInline.tripo3dPrice"
                placeholder="请输入"
                clearable
                controls-position="right"
                :min="0"
              />
              <span class="text-gray-400 text-[12px]">每次生成消费艺术积分.</span>
            </div>
          </el-form-item>
          <!--
            <el-form-item label="链接" prop="picWishKey">
              <div class="w-full">
                <el-input
                  v-model="formInline.replicate_url"
                  placeholder="请输入"
                ></el-input>
              </div>
            </el-form-item> -->

          <!-- <el-form-item
              label="Replicate平台生成超时时间(分钟)"
              label-width="120"
            >
              <div class="flex flex-col w-full">
                <el-input-number
                  v-model="formInline.replicate_timeout"
                  placeholder="请输入"
                  clearable
                  controls-position="right"
                >
                </el-input-number>
                <span class="text-gray-400 text-[12px]"
                  >当任务生成超过时间后，会主动标记为失败任务</span
                >
              </div>
            </el-form-item> -->
        </el-col>
      </el-row>
      <el-form-item label="公告" prop="segmentationNotice">
        <WishEditor v-model:html="formInline.tripo3d_notice" />
      </el-form-item>
    </el-form>
  </el-card>
</template>

  <style scoped>
  ::v-deep .el-card__header {
    padding: 2px 10px;
  }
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
