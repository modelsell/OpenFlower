<script setup lang="ts">
import { NForm, NFormItem, NInput } from 'naive-ui'
import { ref } from 'vue'
import loginFormBootm from './loginFormBootm.vue'
import Phone from './Login/Phone.vue'
import Email from './Login/Email.vue'

const rules = {
	name: [
		{ required: true, message: '请输入姓名', trigger: 'blur' },
		{ min: 2, max: 10, message: '长度在 2 到 10 个字符', trigger: 'blur' },
	],
	password: [
		{ required: true, message: '请输入密码', trigger: 'blur' },
		{ min: 6, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur' },
	],
	code: [
		{ required: true, message: '请输入验证码', trigger: 'blur' },
		{ min: 4, max: 4, message: '长度在 4 个字符', trigger: 'blur' },
	],
}
const formValue = ref({
	name: '',
	password: '',
	code: '',
})
const type = ref('phone')
</script>
<template>
	<div class="form pt-4">
		<Phone
			v-if="type == 'phone'"
			@change-login-type="(e) => (type = e)" />
		<Email
			v-if="type == 'email'"
			@change-login-type="(e) => (type = e)" />
		<!-- <NForm
			ref="formRef"
			label-placement="left"
			inline
			:label-width="80"
			:model="formValue"
			:rules="rules"
		>
			<div class="flex flex-col gap-2 w-full">
				<NFormItem label="账号" path="name">
					<NInput
						v-model:value="formValue.name"
						placeholder="请输入账号/邮箱/手机号"
					/>
				</NFormItem>
				<NFormItem label="验证码" path="password">
					<div class="flex w-full gap-2 justify-center">
						<NInput
							v-model:value="formValue.password"
							placeholder="请输入验证码"
						/>
						<div class="w-32 flex justify-center items-center cursor-pointer">
							发送验证码
						</div>
					</div>
				</NFormItem>
				<div class="deal flex justify-center">
					<n-checkbox class="pr-2"> </n-checkbox>
					我已经阅读并同意
					<div class="color">《用户协议》</div>
					和
					<div class="color">《隐私政策》</div>
				</div>
				<n-button color="#ff6492">
					<div class="flex items-center gap-2">

						<div>立即登录</div>
					</div></n-button
				>
				<loginFormBootm />
			</div>
		</NForm> -->
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
