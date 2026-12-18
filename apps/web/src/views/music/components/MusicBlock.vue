<script setup lang="ts">
import {} from 'vue'
import { SvgIcon } from '@/components/common'
import { wishRenderIcon } from '@/helper'
import MusicCover from './MusicCover.vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
const { isMobile } = useBasicLayout()
export type DropTypes = 'down' | 'del' | 'info'
const props = defineProps<{
	musicImg?: string
	mode: 'List' | 'Info'
	info: Tp.MusicInfo
	isEdit?: boolean
}>()
const $emits = defineEmits(['select'])
const handleSelect = (key: DropTypes) => {
	$emits('select', key)
}
const selInfo = () => {
	!props.isEdit && $emits('select', 'info', props.info)
}
</script>
<template>
	<!--  -->
	<div
		v-if="info"
		class="flex p-3 py-2 bg-[#F7F7FA] dark:bg-[#353944] primaryRadius text-[13px] justify-between items-center cursor-pointer"
		:class="`${
			mode == 'List'
				? isMobile
					? 'w-full mb-[10px]'
					: ' w-[90%] mb-[10px]'
				: ' w-[50%]'
		}`">
		<div
			class="flex items-center gap-2"
			v-if="isEdit">
			<n-checkbox v-model:checked="info.isSel"></n-checkbox>
			<MusicCover
				mode="Info"
				:info="info" />
		</div>
		<div
			class="flex items-center justify-between"
			:class="`${isEdit ? '' : 'w-full'}`"
			@click="selInfo">
			<MusicCover
				mode="Info"
				:info="info"
				v-if="!isEdit" />
			<n-dropdown
				@select="handleSelect"
				trigger="hover"
				:options="[
					{
						label: '下载音乐',
						key: 'down',
						icon: wishRenderIcon('lucide:file-music'),
					},
					{
						label: '删除',
						key: 'del',
						icon: wishRenderIcon('ic:outline-delete'),
					},
				]">
				<SvgIcon
					class="cursor-pointer"
					icon="ri:more-fill" />
			</n-dropdown>
		</div>
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
