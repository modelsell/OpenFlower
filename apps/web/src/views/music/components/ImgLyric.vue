<script setup lang="ts">
import {} from 'vue'
import defaultImg from '@/assets/music/0.png'
import WishScrollBar from '@/components/common/WishScrollBar.vue'
defineProps<{
	activeMusicInfo: Tp.MusicInfo | undefined
	mode: 'List' | 'Info'
	lyric?: boolean
}>()
</script>
<template>
	<div
		class="flex h-full items-center relative"
		v-if="activeMusicInfo"
		:class="`${
			mode == 'List'
				? 'flex-col h-full justify-center pr-[30px]'
				: 'justify-around  '
		}`">
		<div class="absolute top-[0] w-[300px] h-[300px]">
			<img
				draggable="false"
				class="absolute z-[10] left-[50%] translate-x-[-50%] w-[280px] h-[290px]"
				src="../../../assets/Subtract.png"
				alt="" />
			<img
				draggable="false"
				class="absolute left-[50%] translate-x-[-50%] top-[120px] w-[120px] h-[120px]"
				:src="activeMusicInfo.imageUrl || defaultImg"
				alt="" />
		</div>
		<div
			class="lyric absolute w-[200px] top-[300px] h-[calc(100%-300px)]"
			v-if="lyric"
			:class="`${mode == 'List' ? 'h-[330px]' : 'h-[300px]'}`">
			<WishScrollBar
				><div class="lyric-item text-center whitespace-pre-line text-[#fff]">
					{{ activeMusicInfo.lyrics || '暂无歌词' }}
				</div>
			</WishScrollBar>
		</div>
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
