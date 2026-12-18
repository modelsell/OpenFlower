<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import type { FormInst, FormRules } from 'naive-ui'
import { NButton, NForm, NFormItem, NInput, NCheckbox, useMessage } from 'naive-ui'
import { fetchCaptchaImg, fetchLoginAPI, fetchRegisterAPI } from '@/api'
import { useAppStore, useAuthStore } from '@/store'
import { ss, ls } from '@/utils/storage'
import { useRouter } from 'vue-router'
import agreement from './Agreement.vue'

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
const isCheckBox = defineModel('isCheck', {
	required: true,
	type: Boolean,
})

const appStore = useAppStore()
const formRef = ref<FormInst | null>(null)
const Nmessage = useMessage()
const isLogin = ref(props.allowLogin)
watch(() => [props.allowLogin, props.allowRegister], () => {
	if (!props.allowLogin) isLogin.value = false
	else if (!props.allowRegister) isLogin.value = true
})
const loading = ref(false)
const authStore = useAuthStore()
const captchaSvg = ref('')
const theme = computed(() => appStore.theme)

/* isVerifyEmail 为0或者 */
const isVerifyEmail = computed(() => {
	const v = authStore.globalConfig.isVerifyEmail
		? Number(authStore.globalConfig.isVerifyEmail)
		: 1
	return v
})

const registerButtonMsg = computed(() => {
    if (props.isInternational) {
        return isVerifyEmail.value ? 'Send Activation Email' : 'Register Now'
    }
	return isVerifyEmail.value ? '发送激活账户邮件' : '立即注册'
})

const loginButtonMsg = computed(() => {
    return props.isInternational ? 'Login' : '立即登录'
})

const usernamePlaceholder = computed(() => props.isInternational ? 'Username / Email' : '请输入用户名/邮箱号')
const usernameRegisterPlaceholder = computed(() => props.isInternational ? 'Username' : '请输入您的用户名昵称')
const passwordPlaceholder = computed(() => props.isInternational ? 'Password' : '请输入您的账户密码')
const emailPlaceholder = computed(() => props.isInternational ? 'Email Address' : '请填写您的邮箱账号')
const captchaPlaceholder = computed(() => props.isInternational ? 'Captcha Result' : '请填写图中验证码结果')
const inviteCodePlaceholder = computed(() => props.isInternational ? 'Invitation Code (Optional)' : '邀请码[非必填]')

const captchaBgColor = computed(() => {
	return theme.value === 'dark' ? '#363f4f' : '#fff'
})

const registerForm = ref({
	username: '',
	password: '',
	email: '',
	invitedBy: '',
	captchaCode: '',
	captchaId: null,
})

const rememberedUsernameKey = 'openflower.rememberedUsername'
const isRememberAccount = ref(false)

const loginForm = ref({
	username: '',
	password: '',
	email: '',
	invitedBy: '',
})

const rules: FormRules = {
	username: [
		{ required: true, message: props.isInternational ? 'Please enter username' : '请输入用户名', trigger: 'blur' },
		{
			min: 2,
			max: 30,
			message: props.isInternational ? 'Username must be 2-30 characters' : '用户名长度应为 2 到 30 个字符',
			trigger: 'blur',
		},
	],
	password: [
		{ required: true, message: props.isInternational ? 'Please enter password' : '请输入密码', trigger: 'blur' },
		{
			min: 6,
			max: 30,
			message: props.isInternational ? 'Password must be 6-30 characters' : '密码长度应为 6 到 30 个字符',
			trigger: 'blur',
		},
	],
	email: [
		{ required: true, message: props.isInternational ? 'Please enter email' : '请输入邮箱地址', trigger: 'blur' },
		{
			type: 'email',
			message: props.isInternational ? 'Invalid email format' : '请输入正确的邮箱地址',
			trigger: ['blur', 'change'],
		},
	],
	captchaCode: [{ required: true, message: props.isInternational ? 'Please enter captcha' : '请填写验证码', trigger: 'blur' }],
}
const logTips = computed(() => {
    if (props.isInternational) {
        return isLogin.value ? "Don't have an account? Register!" : "Already have an account? Login!"
    }
	return isLogin.value ? '还没账号? 去注册！' : '已有账户去登录！'
})

const canSwitchMode = computed(() => props.allowLogin && props.allowRegister)

const emailRegisterStatus = computed(
	() => Number(authStore.globalConfig.emailRegisterStatus) === 1
)
const $router = useRouter()
function rememberUsername() {
	if (isRememberAccount.value)
		ls.set(rememberedUsernameKey, loginForm.value.username)
	else
		ls.remove(rememberedUsernameKey)
}

function handlerSubmit() {
	if (isLogin.value && !isCheckBox.value) {
		return Nmessage.error(props.isInternational ? 'Please agree to the terms' : '请先同意用户协议')
	}
	formRef.value?.validate(async (errors) => {
		if (!errors) {
			try {
				loading.value = true
				const Interface = isLogin.value ? fetchLoginAPI : fetchRegisterAPI
				const params: any = !isLogin.value
					? registerForm.value
					: {
							username: loginForm.value.username,
							password: loginForm.value.password,
					  }
				const res: any = await Interface(params)
				loading.value = false
				getCaptchaImg()
				const { success, message } = res
				if (!success) {
					// 拦截未激活错误，不弹出红色报错，直接跳转
					if (message && message.includes('未激活')) {
						emit('changeLoginType', 'activate')
						return
					}
					return Nmessage.error(message)
				}
				if (!isLogin.value) {
					const msg = Number(isVerifyEmail)
						? (props.isInternational ? 'Activation email sent!' : '您的账号激活邮件已经发送,请前往邮箱激活您的账户！')
						: (props.isInternational ? 'Registration successful! Please login.' : '您的账号已成功注册、请登录使用吧！')
					Nmessage.success(msg)
					const { email, password } = registerForm.value
					loginForm.value.username = email
					loginForm.value.password = password
					isLogin.value = !isLogin.value
					/* 如果不校验 自动登录 */
					if (!isVerifyEmail.value) {
						autoLogin()
					}
				} else {
					Nmessage.success(props.isInternational ? 'Login Successful!' : '账户登录成功、开始体验吧！')
					authStore.setToken(res.data)
					await authStore.getUserInfo()
					// 已取消邀请码验证机制，保留代码供后续恢复
					// if (authStore.userInfo.status === 0) {
					// 	emit('changeLoginType', 'activate')
					// 	return
					// }
					rememberUsername()
					authStore.setLoginDialog(false)
					ss.remove('invitedBy')
					const redirect = ss.get('loginRedirect') as any
					if (redirect) ss.remove('loginRedirect')
					$router.push({ path: (redirect as string) || '/projects' })
				}
			} catch (error) {
				getCaptchaImg()
				loading.value = false
			}
		}
	})
}

async function autoLogin() {
	const params = {
		username: loginForm.value.username,
		password: loginForm.value.password,
	}
	const res: any = await fetchLoginAPI(params)
	const { success, message } = res
	if (!success) return Nmessage.error(message)
	Nmessage.success(props.isInternational ? 'Login Successful!' : '账户登录成功、开始体验吧！')
	authStore.setToken(res.data)
	await authStore.getUserInfo()
	// 已取消邀请码验证机制，保留代码供后续恢复
	// if (authStore.userInfo.status === 0) {
	// 	emit('changeLoginType', 'activate')
	// 	return
	// }
	rememberUsername()
	authStore.setLoginDialog(false)
	ss.remove('invitedBy')
	const redirect = ss.get('loginRedirect') as any
	if (redirect) ss.remove('loginRedirect')
	if (redirect) {
		$router.push({ path: redirect as string })
	}
}

async function getCaptchaImg() {
	const res: any = await fetchCaptchaImg({ color: captchaBgColor.value })
	captchaSvg.value = res.data.svgCode
	registerForm.value.captchaId = res.data.code
}

onMounted(() => {
	const code = ss.get('invitedBy')
	code && (registerForm.value.invitedBy = code)
	const savedUsername = ls.get(rememberedUsernameKey)
	if (typeof savedUsername === 'string' && savedUsername) {
		loginForm.value.username = savedUsername
		isRememberAccount.value = true
	}
	getCaptchaImg()
})
</script>

<template>
	<div class="pt-[10px] min-h-[300px]">
		<NForm
			v-if="!isLogin"
			ref="formRef"
			:model="registerForm"
			:rules="rules"
			label-placement="left"
			label-width="auto"
			require-mark-placement="right-hanging"
			:style="{ maxWidth: '640px' }">
			<NFormItem path="username">
				<NInput
					v-model:value="registerForm.username"
					:placeholder="usernameRegisterPlaceholder" />
			</NFormItem>
			<NFormItem path="password">
				<NInput
					v-model:value="registerForm.password"
					:placeholder="passwordPlaceholder"
					type="password"
					:maxlength="30"
					show-password-on="click"
					tabindex="0"
					@keyup.enter="handlerSubmit" />
			</NFormItem>
			<NFormItem path="email">
				<NInput
					v-model:value="registerForm.email"
					:placeholder="emailPlaceholder" />
			</NFormItem>
			<NFormItem path="captchaCode">
				<div class="flex items-center w-full space-x-4">
					<NInput
						v-model:value="registerForm.captchaCode"
						class="flex-1"
						:placeholder="captchaPlaceholder" />
					<div v-if="captchaSvg">
						<span
							class="cursor-pointer rounded"
							@click="getCaptchaImg"
							v-safe-html="captchaSvg" />
					</div>
				</div>
			</NFormItem>

			<NFormItem path="invitedBy">
				<NInput
					v-model:value="registerForm.invitedBy"
					:placeholder="inviteCodePlaceholder" />
			</NFormItem>

			<NFormItem>
				<NButton
					block
					type="primary"
					:disabled="loading"
					:loading="loading"
					@click="handlerSubmit">
					{{ registerButtonMsg }}
				</NButton>
			</NFormItem>
		</NForm>

		<!-- login -->
		<NForm
			v-if="isLogin"
			size="large"
			ref="formRef"
			:model="loginForm"
			:rules="rules"
			label-placement="left"
			label-width="auto"
			require-mark-placement="right-hanging"
			:style="{
				maxWidth: '640px',
			}">
			<NFormItem path="username">
				<NInput
					v-model:value="loginForm.username"
					:input-props="{ autocomplete: 'username' }"
					:placeholder="usernamePlaceholder" />
			</NFormItem>

			<NFormItem path="password">
				<NInput
					v-model:value="loginForm.password"
					:input-props="{ autocomplete: 'current-password' }"
					:placeholder="passwordPlaceholder"
					type="password"
					:maxlength="30"
					show-password-on="click"
					tabindex="0"
					@keyup.enter="handlerSubmit" />
			</NFormItem>
			<div class="flex flex-col items-center gap-1 mt-1">
			<div class="flex items-center">
				<NCheckbox v-model:checked="isRememberAccount">
					{{ isInternational ? 'Remember username' : '记住账号' }}
				</NCheckbox>
			</div>
			<agreement v-model:isCheck="isCheckBox" />
		</div>
			<div class="w-full flex justify-center py-[15px] pt-[10px]">
				<n-button
					:disabled="loading"
					:loading="loading"
					class="!w-full !bg-[#edcf83] !border-none !text-black hover:!opacity-90 transition-opacity"
					@click="handlerSubmit">
					<div class="flex items-center gap-2 justify-center align-center">
						<div>{{ loginButtonMsg }}</div>
					</div>
				</n-button>
			</div>
		</NForm>
	</div>
	<span
		class="flex justify-center cursor-pointer text-black"
		v-if="canSwitchMode && emailRegisterStatus">
		<NButton
			text
			@click="isLogin = !isLogin"
			>{{ logTips }}</NButton
		>
	</span>
</template>
