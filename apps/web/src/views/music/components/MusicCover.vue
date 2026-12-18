<script setup lang="ts">
import {} from 'vue'
import defaultImg from '@/assets/music/0.png'
defineProps<{
	mode: 'List' | 'Info'
	info?: Tp.MusicInfo
}>()
</script>
<template>
	<div
		class="flex items-center gap-3"
		v-if="info">
		<img
			class="primaryRadius"
			:class="`${mode == 'List' ? 'w-[35px] h-[35px]' : 'w-[50px] h-[50px]'}`"
			:src="info['imageUrl'] || defaultImg" />
		<div class="flex flex-col justify-around">
			<span class="font-bold"> {{ info.title }} </span>
			<div class="flex gap-2 text-[#828487] text-[11px]">
				<span v-if="info.categoryName">{{ info.categoryName }}</span>
				<span v-if="mode == 'Info'">{{ info.createdAt }} 创建</span>
				<!-- <span class="text-[black] dark:text-[#fff]" v-if="mode == 'Info'">{{
					info.categoryName
				}}</span> -->
			</div>
		</div>
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
