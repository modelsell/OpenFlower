<script lang="ts" setup>
import { computed, ref } from 'vue'
import type { FormInst, FormRules } from 'naive-ui'
import agreement from './Agreement.vue'
import {
	NButton,
	NForm,
	NFormItem,
	NInput,
	useMessage,
	FormItemRule,
} from 'naive-ui'
import {
	fetchLoginByPhoneVerifyAPI,
	fetchSendSms,
} from '@/api'
import { useAuthStore } from '@/store'
import { ss } from '@/utils/storage'
import { useRouter } from 'vue-router'

declare global {
	interface Window {
		AliyunCaptchaConfig?: {
			region: string
			prefix: string
		}
		initAliyunCaptcha?: (options: {
			SceneId: string
			mode: 'popup' | 'embed'
			element: string
			button: string
			success: (captchaVerifyParam: string) => void | Promise<void>
			fail?: (error: unknown) => void
			onError?: (error: unknown) => void
			getInstance?: (instance: AliyunCaptchaInstance) => void
			slideStyle?: {
				width: number
				height: number
			}
			language?: string
			timeout?: number
			zIndex?: number
		}) => void
	}
}

type AliyunCaptchaInstance = {
	show?: () => void
	hide?: () => void
	refresh?: () => void
}

interface Props {
    isInternational?: boolean
    allowLogin?: boolean
    allowRegister?: boolean
}
const props = withDefaults(defineProps<Props>(), {
    isInternational: false,
    allowLogin: true,
    allowRegister: true,
})

interface Emit {
	(ev: 'changeLoginType', val: string): void
}
const emit = defineEmits<Emit>()

const formRef = ref<FormInst | null>(null)
const Nmessage = useMessage()
const loading = ref(false)
const isSendingSms = ref(false)
const authStore = useAuthStore()
const lastSendPhoneCodeTime = ref(0)
const captchaReady = ref(false)
const captchaInitializing = ref(false)
const captchaError = ref('')
const aliyunCaptchaInstance = ref<AliyunCaptchaInstance | null>(null)
const captchaInitPromise = ref<Promise<boolean> | null>(null)

const aliyunCaptchaElementId = 'aliyun-phone-captcha-element'
const aliyunCaptchaButtonId = 'aliyun-phone-captcha-button'
const aliyunCaptchaScriptId = 'aliyun-captcha-script'
const aliyunCaptchaRegion = import.meta.env.VITE_ALIYUN_CAPTCHA_REGION || 'cn'
const aliyunCaptchaPrefix = import.meta.env.VITE_ALIYUN_CAPTCHA_PREFIX?.trim()
const aliyunCaptchaSceneId = import.meta.env.VITE_ALIYUN_CAPTCHA_SCENE_ID?.trim()
const phonePattern = /^1[3-9]\d{9}$/


const loginForm = ref({
	phone: '',
	phoneCode: '',
})

const rules: FormRules = {
	phone: [
		{
			required: true,
			trigger: 'blur',
			validator(rule: FormItemRule, value: string) {
				if (!value) return new Error(props.isInternational ? 'Please enter phone number' : '请输入手机号')
				if (!phonePattern.test(value))
					return new Error(props.isInternational ? 'Invalid phone format' : '请输入正确格式的手机号')

				return true
			},
		},
	],
	phoneCode: [{ required: true, message: props.isInternational ? 'Please enter SMS code' : '请填写手机验证码', trigger: 'blur' }],
}

const loginButtonMsg = computed(() => {
    if (props.allowLogin && props.allowRegister) return props.isInternational ? 'Register / Login' : '注册/登录'
    if (props.allowRegister) return props.isInternational ? 'Register' : '注册'
    return props.isInternational ? 'Login' : '登录'
})

const phonePlaceholder = computed(() => props.isInternational ? 'Phone Number' : '请输入手机号')
const phoneCodePlaceholder = computed(() => props.isInternational ? 'SMS Code' : '请填写手机验证码')
const isPhoneInputValid = computed(() => phonePattern.test(loginForm.value.phone))
const isPhoneCaptchaEnabled = computed(() => Number((authStore.globalConfig as any)?.phoneCaptchaStatus ?? 1) !== 0)
const sendCodeBtnText = computed(() => {
    if (lastSendPhoneCodeTime.value > 0) {
        return `${lastSendPhoneCodeTime.value}s`
    }
    if (isPhoneCaptchaEnabled.value && captchaInitializing.value) {
        return props.isInternational ? 'Loading' : '初始化中'
    }
    if (isPhoneCaptchaEnabled.value && captchaError.value) {
        if (captchaError.value) return props.isInternational ? 'Retry' : '重试初始化'
    }
    return props.isInternational ? 'Send Code' : '发送验证码'
})

//  定时器改变倒计时时间方法
function changeLastSendPhoneCodeTime() {
	if (lastSendPhoneCodeTime.value > 0) {
		setTimeout(() => {
			lastSendPhoneCodeTime.value--
			changeLastSendPhoneCodeTime()
		}, 1000)
	}
}

function isPhoneValid() {
	if (!loginForm.value.phone) {
		Nmessage.error(props.isInternational ? 'Please enter phone number' : '请输入手机号')
		return false
	}

	if (!phonePattern.test(loginForm.value.phone)) {
		Nmessage.error(props.isInternational ? 'Invalid phone format' : '请输入正确格式的手机号')
		return false
	}

	return true
}

function resetAliyunCaptchaAfterSmsSent() {
	if (!isPhoneCaptchaEnabled.value) return

	const captcha = aliyunCaptchaInstance.value
	captcha?.hide?.()
	captchaError.value = ''

	if (captcha?.refresh) {
		captcha.refresh()
		return
	}

	captchaReady.value = false
	aliyunCaptchaInstance.value = null
	captchaInitPromise.value = null
}

async function sendPhoneCodeWithCaptcha(captchaVerifyParam?: string) {
	if (isPhoneCaptchaEnabled.value && !captchaVerifyParam) {
		Nmessage.error(props.isInternational ? 'Please complete slider verification' : '请先完成滑块验证')
		return false
	}

    try {
        isSendingSms.value = true
        const { phone } = loginForm.value
        const params: any = { phone }
		if (captchaVerifyParam) params.captchaVerifyParam = captchaVerifyParam
        const res: any = await fetchSendSms(params)
        const { success, message } = res
        if (success) {
            Nmessage.success(res.data)
            // 记录重新发送倒计时
            lastSendPhoneCodeTime.value = 60
            changeLastSendPhoneCodeTime()
			resetAliyunCaptchaAfterSmsSent()
			return true
        } else {
            Nmessage.error(message)
			return false
        }
    } catch (error) {
        return false
    } finally {
        isSendingSms.value = false
    }
}

/* 发送验证码 */
async function handleSendCaptch(event: MouseEvent) {
    if (!isPhoneValid() || lastSendPhoneCodeTime.value > 0 || isSendingSms.value) {
        event.preventDefault()
        event.stopPropagation()
        return
    }

	if (!isPhoneCaptchaEnabled.value) {
		event.preventDefault()
		event.stopPropagation()
		await sendPhoneCodeWithCaptcha()
		return
	}

    if (captchaError.value || !captchaReady.value) {
        event.preventDefault()
        event.stopPropagation()
        const ready = await ensureAliyunCaptcha()
		if (ready) aliyunCaptchaInstance.value?.show?.()
    }
}
const $router = useRouter()

/* 注册登录 */
function handlerSubmit() {
	if (!isCheckBox.value) {
		return Nmessage.error(props.isInternational ? 'Please agree to the terms' : '请先同意用户协议和隐私政策')
	}
	formRef.value?.validate(async (errors) => {
		if (!errors) {
			try {
				loading.value = true
				const params: any = {
                        phone: loginForm.value.phone,
                        phoneCode: loginForm.value.phoneCode,
                }
				const res: any = await fetchLoginByPhoneVerifyAPI(params)
				loading.value = false

				const { success, message } = res
				if (!success) {
					if (message && message.includes('未激活')) {
						emit('changeLoginType', 'activate')
						return
					}
					return Nmessage.error(message)
				}

                Nmessage.success(props.isInternational ? 'Login Successful!' : '账户登录成功、开始体验吧！')
                authStore.setToken(res.data)
                await authStore.getUserInfo()

                // 已取消邀请码验证机制，保留代码供后续恢复
                // if (authStore.userInfo.status === 0) {
                //      emit('changeLoginType', 'activate')
                //      return
                // }

                authStore.setLoginDialog(false)
                ss.remove('invitedBy')
                const redirect = ss.get('loginRedirect') as any
                if (redirect) ss.remove('loginRedirect')
                $router.push({ path: (redirect as string) || '/projects' })

			} catch (error) {
				loading.value = false
			}
		}
	})
}

const isCheckBox = ref(false)

function loadAliyunCaptchaScript() {
	return new Promise<void>((resolve, reject) => {
		if (window.initAliyunCaptcha) {
			resolve()
			return
		}

		const existing = document.getElementById(aliyunCaptchaScriptId) as HTMLScriptElement | null
		if (existing) {
			if (existing.dataset.loaded === 'true') {
				resolve()
				return
			}
			if (existing.dataset.error === 'true') {
				existing.remove()
			} else {
				existing.addEventListener('load', () => resolve(), { once: true })
				existing.addEventListener('error', reject, { once: true })
				return
			}
		}

		const script = document.createElement('script')
		script.id = aliyunCaptchaScriptId
		script.src = 'https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js'
		script.async = true
		script.onload = () => {
			script.dataset.loaded = 'true'
			resolve()
		}
		script.onerror = (error) => {
			script.dataset.error = 'true'
			script.remove()
			reject(error)
		}
		document.head.appendChild(script)
	})
}

function ensureAliyunCaptcha() {
	if (!aliyunCaptchaPrefix || !aliyunCaptchaSceneId) {
		captchaError.value = props.isInternational ? 'Slider verification is not configured. Contact your administrator.' : '滑块验证服务未配置，请联系管理员'
		Nmessage.error(captchaError.value)
		return Promise.resolve(false)
	}
	if (captchaReady.value && aliyunCaptchaInstance.value) return Promise.resolve(true)
	if (captchaInitPromise.value) return captchaInitPromise.value

	captchaInitializing.value = true
	captchaError.value = ''
	captchaInitPromise.value = new Promise<boolean>(async (resolve) => {
		try {
			window.AliyunCaptchaConfig = {
				region: aliyunCaptchaRegion,
				prefix: aliyunCaptchaPrefix,
			}

			await loadAliyunCaptchaScript()
			if (!window.initAliyunCaptcha) throw new Error('Aliyun captcha script missing')

			window.initAliyunCaptcha({
				SceneId: aliyunCaptchaSceneId,
				mode: 'popup',
				element: `#${aliyunCaptchaElementId}`,
				button: `#${aliyunCaptchaButtonId}`,
				success: async (captchaVerifyParam) => {
					await new Promise(resolve => window.setTimeout(resolve, 300))
					if (captchaError.value) return
					await sendPhoneCodeWithCaptcha(captchaVerifyParam)
				},
				getInstance: (instance) => {
					aliyunCaptchaInstance.value = instance
					captchaReady.value = true
					captchaInitializing.value = false
					resolve(true)
				},
				fail: () => Nmessage.error(props.isInternational ? 'Slider verification failed, please retry' : '滑块验证失败，请重试'),
				onError: (errorInfo) => {
					const message = typeof errorInfo === 'object' && errorInfo
						? `${(errorInfo as any).code || ''} ${(errorInfo as any).msg || ''}`.trim()
						: String(errorInfo || '')
					captchaError.value = message || 'Network Error'
					captchaReady.value = false
					aliyunCaptchaInstance.value = null
					captchaInitializing.value = false
					captchaInitPromise.value = null
					console.error('Aliyun captcha init error:', errorInfo)
					Nmessage.error(props.isInternational ? 'Slider failed to load, please retry' : '滑块验证加载失败，请重试')
					resolve(false)
				},
				slideStyle: {
					width: 360,
					height: 40,
				},
				language: 'cn',
				timeout: 10000,
				zIndex: 9999999,
			})
		} catch (error) {
			captchaError.value = error instanceof Error ? error.message : String(error || 'Network Error')
			captchaInitializing.value = false
			captchaInitPromise.value = null
			console.error('Aliyun captcha init error:', error)
			Nmessage.error(props.isInternational ? 'Slider failed to initialize, please refresh' : '滑块验证初始化失败，请刷新页面重试')
			resolve(false)
		}
	})

	return captchaInitPromise.value
}
</script>

<template>
	<div class="pt-[10px]">
		<!-- Unified Phone Login/Register Form -->
		<NForm
			ref="formRef"
			:model="loginForm"
			size="large"
			:rules="rules"
			label-placement="left"
			label-width="auto"
			require-mark-placement="right-hanging"
			:style="{
				maxWidth: '640px',
			}">
			<NFormItem path="phone">
				<NInput
					v-model:value="loginForm.phone"
					:placeholder="phonePlaceholder" />
			</NFormItem>
			<div :id="aliyunCaptchaElementId"></div>

            <NFormItem path="phoneCode">
                <div class="flex items-center w-full space-x-4">
                    <NInput
                        v-model:value="loginForm.phoneCode"
                        class="flex-1"
                        :placeholder="phoneCodePlaceholder" />
                    <NButton
						:id="aliyunCaptchaButtonId"
						native-type="button"
                        :disabled="loading || (isPhoneCaptchaEnabled && captchaInitializing) || !isPhoneInputValid || lastSendPhoneCodeTime > 0"
                        :loading="loading && isSendingSms"
                        class="!w-[140px] !bg-[#edcf83] !border-none !text-black hover:!opacity-90 transition-opacity"
                        @click="handleSendCaptch">
                        {{ sendCodeBtnText }}
                    </NButton>
                </div>
            </NFormItem>

			<agreement v-model:isCheck="isCheckBox" />

            <div class="w-full flex justify-center py-[15px] pt-[10px]">
                <NButton
                    block
					native-type="button"
                    :disabled="loading"
                    :loading="loading && !isSendingSms"
                    class="!bg-[#edcf83] !border-none !text-black hover:!opacity-90 transition-opacity"
                    @click="handlerSubmit">
                    {{ loginButtonMsg }}
                </NButton>
			</div>
		</NForm>
	</div>
</template>
