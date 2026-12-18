<script setup lang="ts">
import {} from "vue";
import ImgLyric from "./ImgLyric.vue";
import MusicBlock from "./MusicBlock.vue";
import MusicProgress from "./MusicProgress.vue";
</script>
<template>
	<div class="flex flex-col justify-center items-center h-full gap-10">
		<ImgLyric />
		<MusicBlock mode="Info" />
		<MusicProgress mode="Info" />
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
