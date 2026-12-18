<script setup lang="ts">
defineProps<{ activeMusicInfo?: Tp.MusicInfo }>()
import ImgLyric from "./ImgLyric.vue";
import MusicBlock from "./MusicBlock.vue";
import MusicProgress from "./MusicProgress.vue";
</script>
<template>
	<div class="flex flex-col justify-center items-center h-full gap-10">
		<ImgLyric mode="Info" :active-music-info="activeMusicInfo" />
		<MusicBlock v-if="activeMusicInfo" :info="activeMusicInfo" mode="Info" />
		<MusicProgress mode="Info" />
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
