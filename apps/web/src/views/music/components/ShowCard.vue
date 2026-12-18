<script setup lang="ts">
import {} from "vue";
defineProps<{
	img: string;
	imgW: number;
	imgH: number;
	title: string;
	subTitle?: string;
	gap?: number;
	percentage?: number;
}>();
</script>
<template>
	<div
		class="w-full h-full flex flex-col items-center pt-[70px]"
		:class="`gap-${gap || 1}`"
	>
		<img :class="`w-[${imgW}px] h-[${imgH}px]`" :src="img" alt="" />
		<span class="font-bold">{{ title }}</span>
		<span class="text-[#7B7D80] text-[12px]" v-if="subTitle">{{
			subTitle
		}}</span>
		<n-progress
			class="!w-[500px]"
			v-if="percentage"
			type="line"
			:percentage="percentage"
			:show-indicator="false"
		/>
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
