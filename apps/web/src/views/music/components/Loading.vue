<script setup lang="ts">
import {} from "vue";
import showCard from "./ShowCard.vue";
import musicImg from "@/assets/MusicLoading.png";
</script>
<template>
	<showCard
		:img="musicImg"
		:img-w="200"
		:img-h="200"
		:gap="3"
		title="正在作曲队列中..."
	/>
</template>
<style scoped lang="less">
/*  */
</style>
