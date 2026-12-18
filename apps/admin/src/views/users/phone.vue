<route lang="yaml">
meta:
  title: 手机验证码配置
</route>

<script lang="ts" setup>
import { onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import apiConfig from "@/api/modules/config";

const formInline = reactive({
  phoneRegisterStatus: "",
  phoneLoginStatus: "",
  phoneCaptchaStatus: "1",
  aliPhoneAccessKeyId: "",
  aliPhoneAccessKeySecret: "",
  aliPhoneSignName: "",
  aliPhoneTemplateCode: "",
  smsBaoPassword: "",
  smsBaoUser: "",
  smsBaoStatus: "",
  aliPhoneStatus: "",
  yidunSmsStatus: "0",
  yidunSmsSecretId: "",
  yidunSmsSecretKey: "",
  yidunSmsBusinessId: "",
  yidunSmsTemplateId: "17983",
  yidunSmsApiUrl: "https://sms.dun.163yun.com/v2/sendsms",
});

const rules = ref<FormRules>({
  phoneRegisterStatus: [
    { required: false, trigger: "blur", message: "请选择是否开启手机号注册" },
  ],
  phoneLoginStatus: [
    { required: false, trigger: "blur", message: "请选择是否开启手机号登录" },
  ],
  phoneCaptchaStatus: [
    { required: false, trigger: "blur", message: "请选择是否开启短信滑块验证" },
  ],
  aliPhoneAccessKeyId: [
    {
      required: false,
      trigger: "blur",
      message: "请填写阿里云短信服务accessKeyId",
    },
  ],
  aliPhoneAccessKeySecret: [
    {
      required: false,
      trigger: "blur",
      message: "请填写阿里云短信服务accessKeySecret",
    },
  ],
  aliPhoneSignName: [
    {
      required: false,
      trigger: "blur",
      message: "请填写阿里云短信服务的模板签名",
    },
  ],
  aliPhoneTemplateCode: [
    {
      required: false,
      trigger: "blur",
      message: "请填写阿里云短信服务的模板ID",
    },
  ],
  yidunSmsSecretId: [
    {
      required: false,
      trigger: "blur",
      message: "请填写网易易盾SecretId",
    },
  ],
  yidunSmsSecretKey: [
    {
      required: false,
      trigger: "blur",
      message: "请填写网易易盾SecretKey",
    },
  ],
  yidunSmsBusinessId: [
    {
      required: false,
      trigger: "blur",
      message: "请填写网易易盾BusinessId",
    },
  ],
  yidunSmsTemplateId: [
    {
      required: false,
      trigger: "blur",
      message: "请填写网易易盾模板ID",
    },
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
  <div>
    <page-main>
      <el-alert
        :closable="false"
        show-icon
        title="验证码说明"
        description="此处配置手机验证码发送渠道。开启手机号注册后，请至少开启并填写一个短信服务渠道；网易易盾开启时将优先使用网易易盾发送验证码。"
        type="warning"
      />
    </page-main>
    <el-card style="margin: 20px">
      <template #header>
        <div class="flex justify-between">
          <b>手机验证码配置</b>
          <el-button class="button" text @click="handlerUpdateConfig">
            保存设置
          </el-button>
        </div>
      </template>
      <el-form
        ref="formRef"
        :rules="rules"
        :model="formInline"
        label-width="170px"
      >
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="是否开启手机号注册" prop="phoneRegisterStatus">
              <el-tooltip
                class="box-item"
                effect="dark"
                content="如您启用短信验证、则用户端则可以通过手机验证码方式注册！"
                placement="right"
              >
                <el-switch
                  v-model="formInline.phoneRegisterStatus"
                  active-value="1"
                  inactive-value="0"
                />
              </el-tooltip>
            </el-form-item>
          </el-col>

          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="发送短信前启用滑块验证"
              prop="phoneCaptchaStatus"
            >
              <el-tooltip
                class="box-item"
                effect="dark"
                content="默认开启。关闭后发送短信不再经过滑块验证，仅建议临时排障使用。"
                placement="right"
              >
                <el-switch
                  v-model="formInline.phoneCaptchaStatus"
                  active-value="1"
                  inactive-value="0"
                />
              </el-tooltip>
            </el-form-item>
          </el-col>

          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="是否开启手机号登录" prop="phoneLoginStatus">
              <el-tooltip
                class="box-item"
                effect="dark"
                content="如您启用短信登录、则用户端则可以通过手机号的方式登录！"
                placement="right"
              >
                <el-switch
                  v-model="formInline.phoneLoginStatus"
                  active-value="1"
                  inactive-value="0"
                />
              </el-tooltip>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">网易易盾短信配置</el-divider>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="网易易盾启用状态" prop="yidunSmsStatus">
              <el-switch
                v-model="formInline.yidunSmsStatus"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="SecretId" prop="yidunSmsSecretId">
              <el-input
                v-model="formInline.yidunSmsSecretId"
                placeholder="请填写网易易盾SecretId"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="SecretKey" prop="yidunSmsSecretKey">
              <el-input
                v-model="formInline.yidunSmsSecretKey"
                placeholder="请填写网易易盾SecretKey"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="BusinessId" prop="yidunSmsBusinessId">
              <el-input
                v-model="formInline.yidunSmsBusinessId"
                placeholder="请填写网易易盾BusinessId"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="网易易盾模板ID" prop="yidunSmsTemplateId">
              <el-input
                v-model="formInline.yidunSmsTemplateId"
                placeholder="17983"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="网易易盾接口地址" prop="yidunSmsApiUrl">
              <el-input
                v-model="formInline.yidunSmsApiUrl"
                placeholder="https://sms.dun.163yun.com/v2/sendsms"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">阿里云短信配置</el-divider>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="阿里云启用状态" prop="aliPhoneStatus">
              <el-switch
                v-model="formInline.aliPhoneStatus"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="AccessKeyId" prop="aliPhoneAccessKeyId">
              <el-input
                v-model="formInline.aliPhoneAccessKeyId"
                placeholder="请填写AccessKeyId"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item
              label="AccessKeySecret"
              prop="aliPhoneAccessKeySecret"
            >
              <el-input
                v-model="formInline.aliPhoneAccessKeySecret"
                placeholder="请填写AccessKeySecret"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="短信签名" prop="aliPhoneSignName">
              <el-input
                v-model="formInline.aliPhoneSignName"
                placeholder="请填写您申请的短信签名"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="短信模板ID" prop="aliPhoneTemplateCode">
              <el-input
                v-model="formInline.aliPhoneTemplateCode"
                placeholder="请填写短信模板ID"
                clearable
              />
            </el-form-item>
          </el-col>

          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="短信宝启用状态" prop="smsBaoStatus">
              <el-switch
                v-model="formInline.smsBaoStatus"
                active-value="1"
                inactive-value="0"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="短信宝登录账号" prop="smsBaoUser">
              <el-input
                v-model="formInline.smsBaoUser"
                placeholder="请填写短信宝登录账号"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="20" :lg="15" :xl="12">
            <el-form-item label="短信宝登录密码" prop="smsBaoPassword">
              <el-input
                v-model="formInline.smsBaoPassword"
                placeholder="短信宝登录密码"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>
  </div>
</template>
