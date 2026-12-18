<script setup lang="ts">
import { FormInst, FormRules, NForm, NFormItem, NInput } from 'naive-ui'
import { onMounted, ref } from 'vue'
import loginFormBootm from './loginFormBootm.vue'
import { fetchCaptchaImg, fetchLoginAPI, fetchRegisterAPI } from '@/api'
import { useAppStore, useAuthStore } from '@/store'
import { ss } from '@/utils/storage'
import { useRouter } from 'vue-router'
const rules: FormRules = {
	username: [
		{ required: true, message: '请输入用户名', trigger: 'blur' },
		{
			min: 2,
			max: 30,
			message: '用户名长度应为 2 到 30 个字符',
			trigger: 'blur',
		},
	],
	password: [
		{ required: true, message: '请输入密码', trigger: 'blur' },
		{
			min: 6,
			max: 30,
			message: '密码长度应为 6 到 30 个字符',
			trigger: 'blur',
		},
	],
	email: [
		{ required: true, message: '请输入邮箱地址', trigger: 'blur' },
		{
			type: 'email',
			message: '请输入正确的邮箱地址',
			trigger: ['blur', 'change'],
		},
	],
	captchaCode: [{ required: true, message: '请填写验证码', trigger: 'blur' }],
}

const authStore = useAuthStore()
const appStore = useAppStore()
const Nmessage = useMessage()
const captchaSvg = ref('')
const formRef = ref<FormInst | null>(null)
const loading = ref(false)
const isLogin = ref(true)
const theme = computed(() => appStore.theme)
const registerForm = ref({
	username: '',
	password: '',
	email: '',
	invitedBy: '',
	captchaCode: '',
	captchaId: null,
})
const loginForm = ref({
	username: '',
	password: '',
	email: '',
	invitedBy: '',
})
const isCheckBox = ref(false)
const captchaBgColor = computed(() => {
	return theme.value === 'dark' ? '#363f4f' : '#fff'
})
async function getCaptchaImg() {
	const res: any = await fetchCaptchaImg({ color: captchaBgColor.value })
	captchaSvg.value = res.data.svgCode
	registerForm.value.captchaId = res.data.code
}
/* isVerifyEmail 为0或者 */
const isVerifyEmail = computed(() => {
	const v = authStore.globalConfig.isVerifyEmail
		? Number(authStore.globalConfig.isVerifyEmail)
		: 1
	return v
})
async function autoLogin() {
	const params = {
		username: loginForm.value.username,
		password: loginForm.value.password,
	}
	const res: any = await fetchLoginAPI(params)
	const { success, message } = res
	if (!success) return Nmessage.error(message)
	Nmessage.success('账户登录成功、开始体验吧！')
	authStore.setToken(res.data)
	authStore.getUserInfo()
	authStore.setLoginDialog(false)
	ss.remove('invitedBy')
}
function handlerSubmit() {
	if (!isCheckBox.value) {
		return Nmessage.error('请先阅读并同意用户协议和隐私政策!')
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
				if (!success) return Nmessage.error(message)
				if (!isLogin.value) {
					const msg = Number(isVerifyEmail)
						? '您的账号激活邮件已经发送,请前往邮箱激活您的账户！'
						: '您的账号已成功注册、请登录使用吧！'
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
					Nmessage.success('账户登录成功、开始体验吧！')
					authStore.setToken(res.data)
					authStore.getUserInfo()
					authStore.setLoginDialog(false)
					ss.remove('invitedBy')
				}
			} catch (error) {
				getCaptchaImg()
				loading.value = false
			}
		}
	})
}
const router = useRouter()
onMounted(() => {
	if (!isLogin.value) {
		router.push('/')
	}
})
const $emits = defineEmits(['changeLoginType'])
const changeType = (type: Tp.LoginModeType) => {
	$emits('changeLoginType', type)
}
</script>

<template>
	<div class="form pt-4">
		<NForm
			ref="formRef"
			label-placement="left"
			inline
			:label-width="80"
			:model="loginForm"
			:rules="rules">
			<div class="flex flex-col gap-2 w-full">
				<NFormItem
					label="账号"
					path="username">
					<NInput
						v-model:value="loginForm.username"
						placeholder="请输入账号/邮箱/手机号" />
				</NFormItem>
				<NFormItem
					label="密码"
					path="password">
					<NInput
						v-model:value="loginForm.password"
						placeholder="请输入您的账户密码"
						type="password"
						:maxlength="30"
						show-password-on="click"
						tabindex="0"
						@keyup.enter="handlerSubmit" />
				</NFormItem>
				<!-- <NFormItem label="验证码" path="code">
					<NInput v-model:value="formValue.code" placeholder="请输入验证码" type="password"
						show-password-on="mousedown" />
					<div class="codeImg pl-8">
						<img src="https://img1.baidu.com/it/u=1070984255,945844267&fm=253&fmt=auto&app=138&f=PNG?w=491&h=236"
							alt="验证码" />
					</div>
				</NFormItem> -->
				<div class="deal flex justify-center align-center flex-wrap">
					<n-checkbox
						class="pr-2"
						v-model:checked="isCheckBox">
					</n-checkbox>
					<div>我已经阅读并同意</div>
					<div class="color">《用户协议》</div>
					<div>和</div>
					<div class="color">《隐私政策》</div>
				</div>
				<n-button
					color="#ff6492"
					@click="handlerSubmit"
					class="!w-[420px]">
					<div class="flex items-center gap-2 justify-center align-center">
						<div>立即登录</div>
					</div>
				</n-button>
				<loginFormBootm @changeLoginType="changeType" />
			</div>
		</NForm>
	</div>
</template>

<style scoped lang="less">
.form {
	.codeImg {
		img {
			width: 90px;
		}
	}
}

.color {
	color: #ff6492;
	font-size: 12px;
}

.help {
	font-size: 12px;
}
</style>
