<script lang="ts" setup>
import { computed, onMounted, ref } from "vue";
import type { FormInst, FormRules } from "naive-ui";
import {
  NButton,
  NForm,
  NFormItem,
  NInput,
  useMessage,
  FormItemRule,
} from "naive-ui";
import {
  fetchLoginByPhoneVerifyAPI,
  fetchSendSms,
  sendBindPhoneCode,
} from "@/api";
import { useAuthStore } from "@/store";
import { ss } from "@/utils/storage";
import { useRoute } from "vue-router";

declare global {
  interface Window {
    AliyunCaptchaConfig?: {
      region: string;
      prefix: string;
    };
    initAliyunCaptcha?: (options: {
      SceneId: string;
      mode: "popup" | "embed";
      element: string;
      button: string;
      success: (captchaVerifyParam: string) => void | Promise<void>;
      fail?: (error: unknown) => void;
      onError?: (error: unknown) => void;
      getInstance?: (instance: AliyunCaptchaInstance) => void;
      slideStyle?: {
        width: number;
        height: number;
      };
      language?: string;
      timeout?: number;
      zIndex?: number;
    }) => void;
  }
}

type AliyunCaptchaInstance = {
  show?: () => void;
  hide?: () => void;
  refresh?: () => void;
};

const route = useRoute();

const isCheck = defineModel("isCheck", {
  required: true,
  type: Boolean,
});

const props = defineProps<{ bindPhone?: (phone: string, code: string) => Promise<void> }>();

interface Emit {
  (ev: "changeLoginType", val: string): void;
}
const emit = defineEmits<Emit>();

const formRef = ref<FormInst | null>(null);
const Nmessage = useMessage();
const loading = ref(false);
const authStore = useAuthStore();
const captchaReady = ref(false);
const captchaError = ref("");
const captchaRequesting = ref(false);
const aliyunCaptchaInstance = ref<AliyunCaptchaInstance | null>(null);
const captchaInitPromise = ref<Promise<boolean> | null>(null);
const lastSendPhoneCodeTime = ref(0);

const aliyunCaptchaElementId = "aliyun-sms-captcha-element";
const aliyunCaptchaButtonId = "aliyun-sms-captcha-button";
const aliyunCaptchaScriptId = "aliyun-captcha-script";
const aliyunCaptchaRegion = import.meta.env.VITE_ALIYUN_CAPTCHA_REGION || "cn";
const aliyunCaptchaPrefix = import.meta.env.VITE_ALIYUN_CAPTCHA_PREFIX?.trim();
const aliyunCaptchaSceneId =
  import.meta.env.VITE_ALIYUN_CAPTCHA_SCENE_ID?.trim();
const phonePattern = /^1[3-9]\d{9}$/;

const form = ref({
  phone: "",
  phoneCode: "",
  invitedBy: "",
});

const isPhoneValid = computed(() => phonePattern.test(form.value.phone));
const isPhoneCaptchaEnabled = computed(() => Number((authStore.globalConfig as any)?.phoneCaptchaStatus ?? 1) !== 0);

const sendButtonText = computed(() => {
  if (lastSendPhoneCodeTime.value > 0) {
    return `重新发送(${lastSendPhoneCodeTime.value}S)`;
  }
  if (loading.value) return "发送中";
  if (isPhoneCaptchaEnabled.value && captchaRequesting.value) return "验证初始化中";
  if (isPhoneCaptchaEnabled.value && captchaError.value) return "重试初始化";
  return "发送验证码";
});

const rules: FormRules = {
  phone: [
    {
      required: true,
      trigger: "blur",
      validator(rule: FormItemRule, value: string) {
        if (!value) return new Error("请输入手机号");
        else if (!phonePattern.test(value))
          return new Error("请输入正确格式的手机号");

        return true;
      },
    },
  ],
};

//  定时器改变倒计时时间方法
function changeLastSendPhoneCodeTime() {
  if (lastSendPhoneCodeTime.value > 0) {
    setTimeout(() => {
      lastSendPhoneCodeTime.value--;
      changeLastSendPhoneCodeTime();
    }, 1000);
  }
}

function resetAliyunCaptchaAfterSmsSent() {
  if (!isPhoneCaptchaEnabled.value) return;

  const captcha = aliyunCaptchaInstance.value;
  captcha?.hide?.();
  captchaError.value = "";

  if (captcha?.refresh) {
    captcha.refresh();
    return;
  }

  captchaReady.value = false;
  aliyunCaptchaInstance.value = null;
  captchaInitPromise.value = null;
}

async function sendPhoneCodeWithCaptcha(captchaVerifyParam?: string) {
  if (isPhoneCaptchaEnabled.value && !captchaVerifyParam) {
    Nmessage.error("请先完成滑块验证");
    return false;
  }
  if (captchaRequesting.value) return false;

  try {
    captchaRequesting.value = true;
    loading.value = true;
    const params: any = { phone: form.value.phone };
    if (captchaVerifyParam) params.captchaVerifyParam = captchaVerifyParam;
    const res: any = props.bindPhone ? await sendBindPhoneCode(params) : await fetchSendSms(params);
    const { success, message } = res;
    if (success) {
      Nmessage.success(res.data);
      lastSendPhoneCodeTime.value = 60;
      changeLastSendPhoneCodeTime();
      resetAliyunCaptchaAfterSmsSent();
      return true;
    }

    Nmessage.error(message);
    return false;
  } finally {
    captchaRequesting.value = false;
    loading.value = false;
  }
}

async function triggerAliyunCaptcha(event: MouseEvent) {
  formRef.value?.validate((errors) => {
    if (errors) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!isPhoneCaptchaEnabled.value) {
      event.preventDefault();
      event.stopPropagation();
      sendPhoneCodeWithCaptcha();
      return;
    }
    if (captchaError.value || !captchaReady.value) {
      event.preventDefault();
      event.stopPropagation();
      ensureAliyunCaptcha().then((ready) => {
        if (ready) aliyunCaptchaInstance.value?.show?.();
      });
      return;
    }
    if (lastSendPhoneCodeTime.value > 0 || loading.value) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
}

/* 注册登录 */
function handlerSubmit() {
  formRef.value?.validate(async (errors) => {
    if (!errors) {
      try {
        loading.value = true;
        if (!props.bindPhone && !isCheck.value) {
          loading.value = false;
          return Nmessage.error("请先勾选用户协议!");
        }
        if (!form.value.phoneCode) {
          loading.value = false;
          return Nmessage.error("请填写手机验证码");
        }
        if (props.bindPhone) {
          await props.bindPhone(form.value.phone, form.value.phoneCode);
          loading.value = false;
          return;
        }
        const res: any = await fetchLoginByPhoneVerifyAPI(form.value);
        loading.value = false;

        const { success, message } = res;
        if (!success) return Nmessage.error(message);

        Nmessage.success("登录成功、开始体验吧！");
        authStore.setToken(res.data);
        authStore.getUserInfo();
        authStore.setLoginDialog(false);
        window.location.reload();
      } catch (error) {
        loading.value = false;
      }
    }
  });
}

function loadAliyunCaptchaScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.initAliyunCaptcha) {
      resolve();
      return;
    }

    const existing = document.getElementById(
      aliyunCaptchaScriptId
    ) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      if (existing.dataset.error === "true") {
        existing.remove();
      } else {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
    }

    const script = document.createElement("script");
    script.id = aliyunCaptchaScriptId;
    script.src =
      "https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js";
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = (error) => {
      script.dataset.error = "true";
      script.remove();
      reject(error);
    };
    document.head.appendChild(script);
  });
}

function ensureAliyunCaptcha() {
  if (!aliyunCaptchaPrefix || !aliyunCaptchaSceneId) {
    captchaError.value = "滑块验证服务未配置，请联系管理员";
    Nmessage.error(captchaError.value);
    return Promise.resolve(false);
  }
  if (captchaReady.value && aliyunCaptchaInstance.value) return Promise.resolve(true);
  if (captchaInitPromise.value) return captchaInitPromise.value;

  captchaRequesting.value = true;
  captchaReady.value = false;
  captchaError.value = "";
  captchaInitPromise.value = new Promise<boolean>(async (resolve) => {
    try {
      window.AliyunCaptchaConfig = {
        region: aliyunCaptchaRegion,
        prefix: aliyunCaptchaPrefix,
      };
      await loadAliyunCaptchaScript();
      if (!window.initAliyunCaptcha) throw new Error("Aliyun captcha script missing");

      window.initAliyunCaptcha({
        SceneId: aliyunCaptchaSceneId,
        mode: "popup",
        element: `#${aliyunCaptchaElementId}`,
        button: `#${aliyunCaptchaButtonId}`,
        success: async (captchaVerifyParam) => {
          await new Promise(resolve => window.setTimeout(resolve, 300));
          if (captchaError.value) return;
          await sendPhoneCodeWithCaptcha(captchaVerifyParam);
        },
        getInstance: (instance) => {
          aliyunCaptchaInstance.value = instance;
          captchaReady.value = true;
          captchaRequesting.value = false;
          resolve(true);
        },
        fail: () => Nmessage.error("滑块验证失败，请重试"),
        onError: (errorInfo) => {
          const message =
            typeof errorInfo === "object" && errorInfo
              ? `${(errorInfo as any).code || ""} ${(errorInfo as any).msg || ""}`.trim()
              : String(errorInfo || "");
          captchaError.value = message || "Network Error";
          captchaReady.value = false;
          aliyunCaptchaInstance.value = null;
          captchaRequesting.value = false;
          captchaInitPromise.value = null;
          console.error("Aliyun captcha init error:", errorInfo);
          Nmessage.error("滑块验证加载失败，请重试");
          resolve(false);
        },
        slideStyle: {
          width: 360,
          height: 40,
        },
        language: "cn",
        timeout: 10000,
        zIndex: 9999999,
      });
    } catch (error) {
      captchaError.value = error instanceof Error ? error.message : String(error || "Network Error");
      captchaRequesting.value = false;
      captchaInitPromise.value = null;
      console.error("Aliyun captcha init error:", error);
      Nmessage.error("滑块验证初始化失败，请刷新页面重试");
      resolve(false);
    }
  });

  return captchaInitPromise.value;
}

onMounted(() => {
  const code = ss.get("invitedBy");
  code && (form.value.invitedBy = code);
  try {
    form.value.invitedBy = (route.query as any).tab.split(
      "?inVitecode="
    )[1];
  } catch (error) {}
});
</script>

<template>
  <div class="w-full flex-col pt-[5px]">
    <NForm
      size="large"
      ref="formRef"
      :model="form"
      :rules="rules"
      label-placement="left"
      label-width="auto"
      require-mark-placement="right-hanging"
      :style="{ maxWidth: '640px' }"
    >
      <NFormItem path="phone">
        <NInput
          v-model:value="form.phone"
          placeholder="请填写您的手机号"
        />
      </NFormItem>
      <div :id="aliyunCaptchaElementId"></div>
    <div class="items-center w-full space-x-4 flex">
      <NFormItem path="phoneCode">
        <NInput
          v-model:value="form.phoneCode"
          class="flex-1 w-2/3"
          placeholder="请填写手机验证码"
        />
      </NFormItem>
      <NFormItem>
        <NButton
          :id="aliyunCaptchaButtonId"
          block
          type="primary"
          native-type="button"
          class="flex-1 w-1/3"
          :disabled="loading || (isPhoneCaptchaEnabled && captchaRequesting) || !isPhoneValid || lastSendPhoneCodeTime > 0"
          :loading="loading"
          @click="triggerAliyunCaptcha"
        >
          {{ sendButtonText }}
        </NButton>
       </NFormItem>
      </div>
        <NFormItem path="invitedBy" v-show="false">
          <NInput
            v-model:value="form.invitedBy"
            placeholder="邀请码[非必填]"
          />
        </NFormItem>
        <div class="">
        <NFormItem>
          <NButton
            block
            type="primary"
            native-type="button"
            :disabled="loading"
            :loading="loading"
            @click="handlerSubmit"
          >
          <div class="flex space-x-[10px]">
            <SvgIcon icon="mingcute:exit-line" />
            <span>{{ props.bindPhone ? "确认绑定新号码" : "登录 / 注册" }}</span>
          </div>
          </NButton>
        </NFormItem>
        </div>
    </NForm>
  </div>
</template>
