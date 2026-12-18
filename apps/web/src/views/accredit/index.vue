<script setup lang="ts">
import { ref } from 'vue'
import AccreditAPI from '@/api/accredit'
import { useMessage } from 'naive-ui'
import { useRouter } from 'vue-router'
import blackBg from '@/assets/black-bg.png'
import lightBg from '@/assets/bg.png'
import { useIsDark } from '@/hooks/useIsDark'
const isDark = useIsDark()
const $router = useRouter()
const message = useMessage()
const val = ref('')
const submit = async () => {
	if (!val.value) {
		return message.error('请输入授权码')
	}
	await AccreditAPI.setAccredit(val.value)
	message.success('授权成功')
	setTimeout(() => {
		localStorage.setItem('accredit', 'false')
		window.location.href = '/'
	}, 1000)
}
onMounted(() => {
	document.title = '授权'
})
</script>

<template>
	<!-- 登录窗口 -->
	<div
		class="loginBox w-full h-full"
		:style="{
			backgroundImage: `url(${isDark ? blackBg : lightBg})`,
		}">
		<div
			id="loginModal"
			class="flex flex-col items-center bg-[white] dark:bg-[#1C1E24] justify-center w-[500px] h-[300px] px-[50px] gap-[30px]">
			<div class="font-bold text-[25px]">授权</div>
			<n-input
				v-model:value="val"
				placeholder="请输入授权码" />
			<n-button
				type="primary"
				class="!w-full"
				@click="submit">
				<div class="flex items-center gap-2 justify-center align-center">
					<div>提交</div>
				</div> </n-button
			><n-button
				color="#353944"
				class="!w-full">
				<div class="flex items-center gap-2 justify-center align-center">
					<div>联系客服</div>
				</div>
			</n-button>
		</div>
	</div>
</template>
<style lang="less" scoped>
.loginBox {
	background: url('../../assets/bg.png') no-repeat center center;
	background-size: cover;

	#loginModal {
		position: fixed;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		border-radius: 20px;
		text-align: center;

		.wish-title {
			font-weight: 600;
			font-size: 30px;
		}
	}
}

.wxBtn {
	div {
		background-color: #ebecf5;
		border-radius: 20px;
	}

	img {
		width: 90px;
	}
}

@media (max-width: 888px) {
	.loginBox {
		#loginModal {
			width: 94%;
			overflow: hidden;
		}
	}
}
</style>
