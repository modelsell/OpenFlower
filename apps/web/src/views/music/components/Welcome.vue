<script setup lang="ts">
import {} from "vue";
import showCard from "./ShowCard.vue";
import musicImg from "@/assets/musicWelcome.png";
</script>
<template>
	<showCard
		:img="musicImg"
		:img-w="300"
		:img-h="320"
		title="输入灵感,让AI为你作词作曲"
		sub-title="人人都是音乐家"
	/>
	<!-- <div class="w-full h-full flex flex-col items-center gap-1 pt-[70px]">
		<img
			class="w-[300px] h-[320px]"
			src="../../../assets/musicWelcome.png"
			alt=""
		/>
		<span class="font-bold">输入灵感,让AI为你作词作曲</span>
		<span class="text-[#7B7D80] text-[12px]">人人都是音乐家</span>
	</div> -->
</template>
<style scoped lang="less">
/*  */
</style>
