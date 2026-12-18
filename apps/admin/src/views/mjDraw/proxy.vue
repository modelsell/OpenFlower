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
  // mjTimeoutMs: '', // 接口超时时间
  // mjProxy: '0',
  mjProxyImgUrlStatus: "0",
  mjTimeoutMs: "", // 接口超时时间
  fastMjProxyUrl: "", // 快速通道链接
  fastMjProxyKey: "", // 快速通道key
  relaxMjProxyUrl: "", // 普通通道链接
  relaxMjProxyKey: "", // 普通通道key
  mjProxyImgUrl: "", // 代理图片地址
  mjNotifyImgUrl: "", // 绘图通知地址
  mjNoticeInfo: "", // 绘图公告
  mjNotSaveImg: "0",
  // mjUseBaiduFy: '0',
  // mjHideNotBlock: '0',
  // mjHideWorkIn: '0',
  mjChannel: "3", // 默认通道1快速2普通3默认
  aiFaceNoticeInfo: "", // 换脸公告
  blendNoticeInfo: "", // 混图公告
  dellDrawNoticeInfo: "", // 解析公告
  chatHistoryMood: "true",
  mj_integral_type: "mjDraw",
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
          <b>MJ参数设置</b>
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
        <el-form-item label="扣除积分类型">
          <WishIntegral v-model:model="formInline.mj_integral_type" />
        </el-form-item>
        <el-form-item
          label="MJ视图配置"
          prop="fastMjProxyUrl"
          label-width="150"
        >
          <el-radio-group v-model="formInline.chatHistoryMood">
            <el-radio :value="'false'">聊天布局</el-radio>
            <el-radio :value="'true'">卡片布局</el-radio>
          </el-radio-group>
        </el-form-item>
        <h4>
          快速通道API配置(支持对接中转API，但必须支持)<el-tooltip
            class="box-item"
            effect="dark"
            placement="right"
          >
            <template #content>
              <div style="width: 600px">
                快速模式为fast模式、你可以配置专用通道、可以对接中转API或者midjourney-proxy-plus程序、我们会通过accountFilter的modes的方式帮你区分统一程序的不同通道
                并发限制数量用于限制一个用户队列中过多的任务、用于平均资源、设置为0表示不限制、设置为-1表示禁用此功能、暂停开放绘图、设置正数表示正常开启！
              </div>
            </template>
            <el-icon class="ml-3 cursor-pointer">
              <QuestionFilled />
            </el-icon>
          </el-tooltip>
        </h4>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="MJ绘画代理地址"
              prop="fastMjProxyUrl"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastMjProxyUrl"
                placeholder="https:**********bc.org"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="MJ秘钥信息"
              prop="fastMjProxyKey"
              label-width="150"
            >
              <el-input
                v-model="formInline.fastMjProxyKey"
                placeholder="sk-l0mBkOizVtdIuPP64**********74eF6B283E574EbCe1d70"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <h4>
          普通通道API配置(支持对接中转API，但必须支持)<el-tooltip
            class="box-item"
            effect="dark"
            placement="right"
          >
            <template #content>
              <div style="width: 600px">
                普通模式为relax模式、你可以配置专用通道、可以对接中转API或者midjourney-proxy-plus程序、我们会通过accountFilter的modes的方式帮你区分统一程序的不同通道
                并发限制数量用于限制一个用户队列中过多的任务、用于平均资源、设置为0表示不限制、设置为-1表示禁用此功能、暂停开放绘图、设置正数表示正常开启！
              </div>
            </template>
            <el-icon class="ml-3 cursor-pointer">
              <QuestionFilled />
            </el-icon>
          </el-tooltip>
        </h4>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="MJ绘画代理地址"
              prop="relaxMjProxyUrl"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxMjProxyUrl"
                placeholder="https:/**********eabc.org"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="MJ秘钥信息"
              prop="relaxMjProxyKey"
              label-width="150"
            >
              <el-input
                v-model="formInline.relaxMjProxyKey"
                placeholder="AFA5**********IBSV"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider />
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="不存储图片" prop="mjNotSaveImg">
              <el-switch
                v-model="formInline.mjNotSaveImg"
                active-value="1"
                inactive-value="0"
              />
              <el-tooltip class="box-item" effect="dark" placement="right">
                <template #content>
                  <div style="width: 250px">
                    默认会存储图片到配置的存储中、如果开启此选择则表示不保存原图到我们配置的存储上、那么则必须配置一个图片反代地址、直接反代访问原始图片、这样可以进一步节省空间、需要您部署mj-proxy项目并填写基础地址即可！
                  </div>
                </template>
                <el-icon class="ml-3 cursor-pointer">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="Mj图片代理地址开关" label-width="150">
              <el-switch
                v-model="formInline.mjProxyImgUrlStatus"
                active-value="1"
                inactive-value="0"
              /><el-tooltip class="box-item" effect="dark" placement="right">
                <template #content>
                  <div style="width: 600px">
                    Midjourney图片地址无法直接访问、请配置图片代理地址用于访问图片！
                  </div>
                </template>
                <el-icon class="ml-3 cursor-pointer">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="Mj图片代理地址"
              prop="mjProxyImgUrl"
              label-width="150"
            >
              <el-input
                v-model="formInline.mjProxyImgUrl"
                placeholder="https://**********abc.org/"
                clearable
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <h4>
          绘图基础配置（必填）<el-tooltip
            class="box-item"
            effect="dark"
            placement="right"
          />
        </h4>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="默认打开通道"
              prop="mjChannel"
              label-width="150"
            >
              <el-radio-group v-model="formInline.mjChannel" size="small">
                <el-radio value="0" border> 快速通道 </el-radio>
                <el-radio value="1" border> 普通通道 </el-radio>
                <el-radio value="2" border> 默认通道 </el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="绘画超时设置"
              prop="mjTimeoutMs"
              label-width="150"
            >
              <el-input v-model="formInline.mjTimeoutMs" placeholder="默认 600">
                <template #suffix> 秒 </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>
        <h4>
          绘图模块公告（扣款提示）<el-tooltip
            class="box-item"
            effect="dark"
            placement="right"
          >
            <template #content>
              <div style="width: 600px">
                我们在绘图版本为你提供了一块区域用于展示你的公告内容、你可以填写md、html、富文本的方式插入此公告、告知用于使用当前模块的价格！
              </div>
            </template>
            <el-icon class="ml-3 cursor-pointer">
              <QuestionFilled />
            </el-icon>
          </el-tooltip>
        </h4>
        <el-row>
          <el-col :span="24">
            <el-form-item label="绘图公告" prop="mjNoticeInfo">
              <WishEditor v-model:html="formInline.mjNoticeInfo" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="换脸公告" prop="aiFaceNoticeInfo">
              <WishEditor v-model:html="formInline.aiFaceNoticeInfo" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="混图公告" prop="blendNoticeInfo">
              <WishEditor v-model:html="formInline.blendNoticeInfo" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="解析公告" prop="dellDrawNoticeInfo">
              <WishEditor v-model:html="formInline.dellDrawNoticeInfo" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
