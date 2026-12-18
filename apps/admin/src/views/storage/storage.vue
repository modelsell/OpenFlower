<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from "vue"
import { ElMessage } from "element-plus"
import type { FormInstance } from "element-plus"
import apiConfig from "@/api/modules/config"

const formInline = reactive<{
  storageType: // 腾讯
  | "tencent"
    // 阿里
    | "ali"
    // 图床
    | "chevereto"
    // Cloudflare R2
    | "r2"
    // 本地
    | "local"
  storageStatus: "1" | "0"
}>({
  storageType: "tencent",
  storageStatus: "1",
})

const queryFormInline = async () => {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(formInline),
  })
  Object.assign(formInline, res.data)
}
const saveFormInline = async () => {
  await apiConfig.setConfig({
    settings: fotmatSetting(formInline),
  })
  ElMessage.success("变更配置信息成功")
}

//腾讯云参数配置
const tencentformInline = reactive({
  tencentCosStatus: "",
  cosSecretId: "",
  cosSecretKey: "",
  cosBucket: "",
  cosRegion: "",
  tencentCosAcceleratedDomain: "",
})

//阿里云参数配置
const aliformInline = reactive({
  aliOssStatus: "",
  aliOssAccessKeyId: "",
  aliOssAccessKeySecret: "",
  aliOssRegion: "",
  aliOssBucket: "",
  aliOssAcceleratedDomain: "",
})

// Cloudflare R2 参数配置
const r2formInline = reactive({
  r2Status: "",
  r2AccountId: "",
  r2AccessKeyId: "",
  r2SecretAccessKey: "",
  r2Bucket: "",
  r2PublicDomain: "",
})

//cheveretoo图床配置
const cheveformInline = reactive({
  cheveretoStatus: "",
  cheveretoUploadPath: "",
  cheveretoKey: "",
})

//本地参数配置
const lohostformInline = reactive({
  localStatus: "",
  localhostLink: "",
  // 反代域名
  localProxyLink: "",
})

const radio = ref("1")

const formRef = ref<FormInstance>()

//读取腾讯存储配置
async function querytencentconfig() {
  const res = await apiConfig.queryConfig({
    // keys: [
    //   "cosSecretKey",
    //   "cosBucket",
    //   "cosRegion",
    //   "cosSecretId",
    //   "tencentCosStatus",
    //   "tencentCosAcceleratedDomain",
    // ],
    keys: Object.keys(tencentformInline),
  })
  Object.assign(tencentformInline, res.data)
}
//修改腾讯存储配置
function handlerUpdateTencentConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({
          settings: fotmatSetting(tencentformInline),
        })
        ElMessage.success("变更配置信息成功")
        saveFormInline()
      } catch (error) {}
      querytencentconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

//腾讯云配置检查
const customTencentRules = computed(() => {
  return [
    {
      required: Number(tencentformInline.tencentCosStatus) === 1,
      message: "开启配置后请填写此项",
      trigger: "change",
    },
  ]
})

//读取阿里云存储配置
async function queryaliconfig() {
  const res = await apiConfig.queryConfig({
    // keys: [
    //   "aliOssAccessKeySecret",
    //   "aliOssRegion",
    //   "aliOssBucket",
    //   "aliOssAccessKeyId",
    //   "aliOssStatus",
    //   "aliOssAcceleratedDomain",
    // ],
    keys: Object.keys(aliformInline),
  })
  Object.assign(aliformInline, res.data)
}
//修改阿里云存储配置
function handlerUpdateAliConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(aliformInline) })
        ElMessage.success("变更配置信息成功")
        saveFormInline()
      } catch (error) {}
      querytencentconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

//阿里云配置检查
const customAliRules = computed(() => {
  return [
    {
      required: Number(aliformInline.aliOssStatus) === 1,
      message: "开启配置后请填写此项",
      trigger: "change",
    },
  ]
})

async function queryR2Config() {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(r2formInline),
  })
  Object.assign(r2formInline, res.data)
}

function handlerUpdateR2Config() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(r2formInline) })
        await saveFormInline()
      } catch (error) {}
      queryR2Config()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

const customR2Rules = computed(() => {
  return [
    {
      required: Number(r2formInline.r2Status) === 1,
      message: "开启配置后请填写此项",
      trigger: "change",
    },
  ]
})

//读取chevereto存储配置
async function querycheveretoconfig() {
  const res = await apiConfig.queryConfig({
    keys: ["cheveretoKey", "cheveretoUploadPath", "cheveretoStatus"],
  })
  Object.assign(cheveformInline, res.data)
}
//修改chevereto存储配置
function handlerUpdateCheveretoConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({ settings: fotmatSetting(cheveformInline) })
        ElMessage.success("变更配置信息成功")
        saveFormInline()
      } catch (error) {}
      querytencentconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

//chevereto配置检查
const customCheveretoRules = computed(() => {
  return [
    {
      required: Number(cheveformInline.cheveretoStatus) === 1,
      message: "开启配置后请填写此项",
      trigger: "change",
    },
  ]
})

//读取本地存储配置
async function queryLocalconfig() {
  const res = await apiConfig.queryConfig({
    keys: Object.keys(lohostformInline),
  })
  Object.assign(lohostformInline, res.data)
}
//修改本地存储配置
function handlerUpdateLocalConfig() {
  formRef.value?.validate(async (valid) => {
    if (valid) {
      try {
        await apiConfig.setConfig({
          settings: fotmatSetting(lohostformInline),
        })
        ElMessage.success("变更配置信息成功")
        saveFormInline()
      } catch (error) {}
      querytencentconfig()
    } else {
      ElMessage.error("请填写完整信息")
    }
  })
}

//本地配置检查
const customLoalhostRules = computed(() => {
  return [
    {
      required: Number(lohostformInline.localStatus) === 1,
      message: "开启配置后请填写此项",
      trigger: "change",
    },
  ]
})

//公共读取配置
function fotmatSetting(settings: any) {
  return Object.keys(settings).map((key) => {
    return {
      configKey: key,
      configVal: settings[key],
    }
  })
}

onMounted(() => {
  queryFormInline()
  //待优化 选取在去读取配置
  querytencentconfig()
  //读取阿里云配置
  queryaliconfig()
  //读取chevereto配置
  querycheveretoconfig()
  //读取 Cloudflare R2 配置
  queryR2Config()
  //读取本地配置
  queryLocalconfig()
})
</script>

<template>
  <div>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>存储参数设置</b>
        </div>
      </template>
      <el-form ref="formRef" label-width="120px">
        <div class="mb-2 ml-4">
          <el-radio-group v-model="formInline.storageType">
            <el-radio value="tencent" size="large">腾讯云</el-radio>
            <el-radio value="ali" size="large">阿里云</el-radio>
            <el-radio value="r2" size="large">Cloudflare R2</el-radio>
            <!-- <el-radio value="chevereto" size="large">chevereto图床</el-radio> -->
            <el-radio value="local" size="large">本地存储</el-radio>
          </el-radio-group>
        </div>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="储存服务启用状态" prop="tencentformInline">
              <el-switch
                v-model="formInline.storageStatus"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <el-card style="margin: 20px">
      <span v-if="formInline.storageType === 'tencent'">
        <div>
          <page-main>
            <el-alert
              :closable="false"
              show-icon
              title="腾讯云COS参数设置"
              description="前往腾讯云申请对象存储服务、更多配置详见文档、申请服务前往 https://console.cloud.tencent.com/cos ！！"
              type="success"
            />
          </page-main>
          <el-card style="margin: 20px">
            <template #header>
              <div class="flex justify-between">
                <b>腾讯云COS参数设置</b>
                <el-button
                  class="button"
                  text
                  @click="handlerUpdateTencentConfig"
                >
                  保存设置
                </el-button>
              </div>
            </template>
            <el-form
              ref="formRef"
              :model="tencentformInline"
              label-width="120px"
            >
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="SecretId"
                    prop="cosSecretId"
                    :rules="customTencentRules"
                  >
                    <el-input
                      v-model="tencentformInline.cosSecretId"
                      placeholder="请填写SecretId"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="SecretKey"
                    prop="cosSecretKey"
                    :rules="customTencentRules"
                  >
                    <el-input
                      v-model="tencentformInline.cosSecretKey"
                      placeholder="请填写SecretKey"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="存储桶名称"
                    prop="cosBucket"
                    :rules="customTencentRules"
                  >
                    <el-input
                      v-model="tencentformInline.cosBucket"
                      placeholder="请填写存储桶名称"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="所属地域"
                    prop="cosRegion"
                    :rules="customTencentRules"
                  >
                    <el-input
                      v-model="tencentformInline.cosRegion"
                      placeholder="请填写所属地域(ap-guangzhou)"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="全球加速域名"
                    prop="tencentCosAcceleratedDomain"
                  >
                    <el-input
                      v-model="tencentformInline.tencentCosAcceleratedDomain"
                      placeholder="如您是国外服务器可开启全球加速域名得到更快响应速度、同理也会更高计费！"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-card>
        </div>
      </span>
      <span v-if="formInline.storageType === 'ali'">
        <div>
          <page-main>
            <el-alert
              :closable="false"
              show-icon
              title="阿里云COS参数说明"
              description="阿里云的对象存储oss服务、前往阿里云申请oss服务 https://oss.console.aliyun.com/ 、如果同时开启多个存储服务、腾讯云高于阿里云优先级！"
              type="success"
            />
          </page-main>
          <el-card style="margin: 20px">
            <template #header>
              <div class="flex justify-between">
                <b>阿里云OSS参数设置</b>
                <el-button class="button" text @click="handlerUpdateAliConfig">
                  保存设置
                </el-button>
              </div>
            </template>
            <el-form ref="formRef" :model="aliformInline" label-width="120px">
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item label="服务启用状态" prop="cheveretoStatus">
                    <el-switch
                      v-model="aliformInline.aliOssStatus"
                      active-value="1"
                      inactive-value="0"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="accessKeyId"
                    prop="aliOssAccessKeyId"
                    :rules="customAliRules"
                  >
                    <el-input
                      v-model="aliformInline.aliOssAccessKeyId"
                      placeholder="请填写SecretId"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="keySecret"
                    prop="aliOssAccessKeySecret"
                    :rules="customAliRules"
                  >
                    <el-input
                      v-model="aliformInline.aliOssAccessKeySecret"
                      placeholder="请填写SecretKey"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="存储桶名称"
                    prop="aliOssBucket"
                    :rules="customAliRules"
                  >
                    <el-input
                      v-model="aliformInline.aliOssBucket"
                      placeholder="请填写存储桶名称"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="所属地域"
                    prop="aliOssRegion"
                    :rules="customAliRules"
                  >
                    <el-input
                      v-model="aliformInline.aliOssRegion"
                      placeholder="请填写所属地域(oss-cn-shanghai)"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="自定义域名"
                    prop="aliOssAcceleratedDomain"
                  >
                    <el-input
                      v-model="aliformInline.aliOssAcceleratedDomain"
                      placeholder="请填写自定义域名"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-card>
        </div>
      </span>
      <span v-if="formInline.storageType === 'r2'">
        <div>
          <page-main>
            <el-alert
              :closable="false"
              show-icon
              title="Cloudflare R2 参数说明"
              description="使用 R2 的 S3 API Token 上传文件。公开访问域名请填写已绑定存储桶的自定义域名或 R2.dev 域名，系统会用它生成上传后的文件地址。"
              type="success"
            />
          </page-main>
          <el-card style="margin: 20px">
            <template #header>
              <div class="flex justify-between">
                <b>Cloudflare R2 参数设置</b>
                <el-button class="button" text @click="handlerUpdateR2Config">
                  保存设置
                </el-button>
              </div>
            </template>
            <el-form ref="formRef" :model="r2formInline" label-width="150px">
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item label="服务启用状态" prop="r2Status">
                    <el-switch
                      v-model="r2formInline.r2Status"
                      active-value="1"
                      inactive-value="0"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="Account ID"
                    prop="r2AccountId"
                    :rules="customR2Rules"
                  >
                    <el-input
                      v-model="r2formInline.r2AccountId"
                      placeholder="Cloudflare Account ID"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="Access Key ID"
                    prop="r2AccessKeyId"
                    :rules="customR2Rules"
                  >
                    <el-input
                      v-model="r2formInline.r2AccessKeyId"
                      placeholder="R2 API Token Access Key ID"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="Secret Access Key"
                    prop="r2SecretAccessKey"
                    :rules="customR2Rules"
                  >
                    <el-input
                      v-model="r2formInline.r2SecretAccessKey"
                      type="password"
                      show-password
                      placeholder="R2 API Token Secret Access Key"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="存储桶名称"
                    prop="r2Bucket"
                    :rules="customR2Rules"
                  >
                    <el-input
                      v-model="r2formInline.r2Bucket"
                      placeholder="R2 Bucket 名称"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="公开访问域名"
                    prop="r2PublicDomain"
                    :rules="customR2Rules"
                  >
                    <el-input
                      v-model="r2formInline.r2PublicDomain"
                      placeholder="例如 https://assets.example.com"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-card>
        </div>
      </span>
      <!-- <span v-if="formInline.storageType === 'chevereto'">
        <div>
          <page-main>
            <el-alert
              :closable="false"
              show-icon
              title="chevereto图床配置说明"
              description="chevereto图床官方文档 https://v4-docs.chevereto.com/developer/api/api-v1.html 同时开启多个存储会以菜单排序优先级开启使用"
              type="success"
            />
          </page-main>
          <el-card style="margin: 20px">
            <template #header>
              <div class="flex justify-between">
                <b>chevereto图床参数设置</b>
                <el-button
                  class="button"
                  text
                  @click="handlerUpdateCheveretoConfig"
                >
                  保存设置
                </el-button>
              </div>
            </template>
            <el-form ref="formRef" :model="cheveformInline" label-width="100px">
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item label="服务启用状态" prop="cheveretoStatus">
                    <el-switch
                      v-model="cheveformInline.cheveretoStatus"
                      active-value="1"
                      inactive-value="0"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="上传地址"
                    prop="cheveretoUploadPath"
                    :rules="customCheveretoRules"
                  >
                    <el-input
                      v-model="cheveformInline.cheveretoUploadPath"
                      placeholder="请填写您的图床上传地址"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="ApiKey"
                    prop="cheveretoKey"
                    :rules="customCheveretoRules"
                  >
                    <el-input
                      v-model="cheveformInline.cheveretoKey"
                      placeholder="请填写ApiKey"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-card>
        </div>
      </span> -->
      <span v-if="formInline.storageType === 'local'">
        <div>
          <page-main>
            <el-alert
              :closable="false"
              show-icon
              title="本地存储"
              description="同时开启多个存储会以菜单排序优先级开启使用"
              type="success"
            />
          </page-main>
          <el-card style="margin: 20px">
            <template #header>
              <div class="flex justify-between">
                <b>本地存储参数设置</b>
                <el-button
                  class="button"
                  text
                  @click="handlerUpdateLocalConfig"
                >
                  保存设置
                </el-button>
              </div>
            </template>
            <el-form
              ref="formRef"
              :model="lohostformInline"
              label-width="120px"
            >
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item label="启用状态" prop="localStatus">
                    <el-switch
                      v-model="lohostformInline.localStatus"
                      active-value="1"
                      inactive-value="0"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item
                    label="域名"
                    prop="localhostLink"
                    :rules="customLoalhostRules"
                  >
                    <el-input
                      v-model="lohostformInline.localhostLink"
                      placeholder="填写当前域名 例 https://test.com"
                      clearable
                    />
                  </el-form-item>
                </el-col>
                <el-col :xs="24" :md="20" :lg="15" :xl="12">
                  <el-form-item label="反代域名">
                    <el-input
                      v-model="lohostformInline.localProxyLink"
                      placeholder="填写当前域名 例 https://test.com"
                      clearable
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
          </el-card>
        </div>
      </span>
    </el-card>
  </div>
</template>
