<script setup lang='ts'>
import { NAlert, NButton, NIcon, NModal, NResult, NTabPane, NTabs } from 'naive-ui'
import { computed, ref } from 'vue'
import { CloseOutline } from '@vicons/ionicons5'
import Phone from './Login/Phone.vue'
import Email from './Login/Email.vue'
import Agreement from '@/views/login/components/Login/Agreement.vue'
import { useAuthStore } from '@/store'

defineProps<Props>()
const authStore = useAuthStore()

const registerSendStatus = computed(() => {
  return Number(authStore.globalConfig.registerSendStatus)
})

const registerSendModel3Count = computed(() => {
  return Number(authStore.globalConfig.registerSendModel3Count)
})

const registerSendModel4Count = computed(() => {
  return Number(authStore.globalConfig.registerSendModel4Count)
})

const registerSendDrawMjCount = computed(() => {
  return Number(authStore.globalConfig.registerSendDrawMjCount)
})

const phoneRegisterStatus = computed(() => Number(authStore.globalConfig.phoneRegisterStatus) === 1)
const emailRegisterStatus = computed(() => Number(authStore.globalConfig.emailRegisterStatus) === 1)

const disabledReg = computed(() => {
  return !phoneRegisterStatus.value && !emailRegisterStatus.value
})

interface Props {
  visible: boolean
}

const registerTips = computed(() => (`首次认证：赠送${registerSendModel3Count.value}积分基础模型 | ${registerSendModel4Count.value}积分高级模型 | ${registerSendDrawMjCount.value}积分绘画`))

const isCheck = ref(false)
</script>

<template>
  <NModal :show="visible" style="width: 90%; max-width: 500px">
    <div class="p-5 bg-white rounded dark:bg-slate-800">
      <div class="absolute top-3 right-3 cursor-pointer z-30" @click="authStore.setLoginDialog(false)">
        <NIcon size="20" color="#0e7a0d">
          <CloseOutline />
        </NIcon>
      </div>
      <!-- register -->
      <NTabs v-if="!disabledReg" type="line" animated>
        <NTabPane v-if="emailRegisterStatus" name="email" tab="邮箱号登录">
          <Email v-model:is-check="isCheck" />
        </NTabPane>
        <NTabPane v-if="phoneRegisterStatus" name="phone" tab="手机号登录">
          <Phone v-model:is-check="isCheck" />
        </NTabPane>
      </NTabs>
      <Agreement v-if="!disabledReg" v-model:is-check="isCheck" />
      <NAlert v-if="registerSendStatus && !disabledReg" type="success" :show-icon="false" class="mt-5">
        {{ registerTips }}
      </NAlert>

      <div v-if="disabledReg">
        <NResult
          size="small"
          status="403"
          title="网站已经关闭注册通道"
          description="请联系管理员开通吧"
        >
          <template #footer>
            <NButton @click="authStore.setLoginDialog(false)">
              知道了
            </NButton>
          </template>
        </NResult>
      </div>
    </div>
  </NModal>
</template>
