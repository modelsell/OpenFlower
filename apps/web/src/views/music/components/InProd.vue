<script setup lang="ts">
import {} from "vue";
import showCard from "./ShowCard.vue";
import musicImg from "@/assets/InProduction.png";
defineProps<{
	percentage?: number;
}>();
</script>
<template>
	<showCard
		:img="musicImg"
		:img-w="200"
		:img-h="200"
		:gap="3"
		title="作曲生成中 30%"
		:percentage="percentage || 10"
	/>
</template>
<style scoped lang="less">
/*  */
</style>
