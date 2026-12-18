<script setup lang="ts">
import { ref } from 'vue'
import Phone from './Login/Phone.vue'
import Email from './Login/Email.vue'

const isCheck = ref(false)
const type = ref('phone')
</script>
<template>
	<div class="form pt-4">
		<Phone
			v-if="type == 'phone'"
			@change-login-type="(e) => (type = e)" />
		<Email
			v-model:isCheck="isCheck"
			v-if="type == 'email'"
			@change-login-type="(e) => (type = e)" />
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
