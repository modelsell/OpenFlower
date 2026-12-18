<script setup lang="ts">
const $emits = defineEmits(["changeLoginType"]);
const goReg = (type: Tp.LoginModeType) => {
	$emits("changeLoginType", type);
};
</script>
<template>
	<div class="help flex justify-between py-4">
		<div class="flex gap-2 justify-center align-center">
			<div>没有账号?</div>
			<div class="color cursor-pointer" @click="goReg('registry')">
				立即注册
			</div>
		</div>
		<div class="flex gap-2 justify-center align-center">
			<div>忘记密码?</div>
			<div class="color cursor-pointer" @click="goReg('getBack')">找回密码</div>
		</div>
	</div>
</template>

<style scoped lang="less">
.color {
	color: #ff6492;
	font-size: 12px;
}
</style>
