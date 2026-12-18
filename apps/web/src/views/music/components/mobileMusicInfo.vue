<script setup lang="ts">
import MusicTray from './MusicTray.vue'
import { useDialog } from 'naive-ui'
import MusicProgress from './MusicProgress.vue'
import WishScrollBar from '@/components/common/WishScrollBar.vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
const { isSmallLg } = useBasicLayout()
const dialog = useDialog()
const props = defineProps<{
	info?: Tp.MusicInfo
	min?: string
	progress?: number
	activeMusicPlayMin?: string
	musicStatus?: boolean
}>()
const $emits = defineEmits([
	'del',
	'select',
	'showMusicList',
	'changeMusicStatus',
	'changeProgress',
	'nextMusic',
	'prevMusic',
])
const onDel = () => {
	dialog.warning({
		title: '删除',
		content: '确定删除该音乐吗？',
		positiveText: '确定',
		negativeText: '取消',
		onPositiveClick: () => {
			$emits('del', [props.info])
		},
	})
}
const activeSwiper = ref(0)
const onUpdateCurrentIndex = (index: number) => {
	console.log(index)
	activeSwiper.value = index
}
</script>

<template>
	<div
		class="flex w-full justify-center pt-[20px] flex-col px-4 gap-4"
		v-if="info">
		<div class="h-[400px] flex flex-col gap-[10px]">
			<div class="flex justify-center items-center gap-4">
				<div
					@click="onUpdateCurrentIndex(i - 1)"
					class="w-[8px] h-[8px] rounded-[50%] cursor-pointer"
					:class="
						i - 1 == activeSwiper ? 'bg-[--primaryColor]' : 'bg-[#EBECF5]'
					"
					v-for="i in 2"
					:key="i"></div>
			</div>
			<n-carousel
				v-model:current-index="activeSwiper"
				@change="onUpdateCurrentIndex"
				keyboard
				direction="horizontal"
				touchable
				dot-placement="top"
				:show-dots="false">
				<n-carousel-item>
					<div class="flex w-full h-full justify-center">
						<MusicTray
							:info="props.info"
							:w="400"
							:h="400"
							:top="140" />
					</div>
				</n-carousel-item>
				<n-carousel-item>
					<div class="flex flex-col whitespace-line relative w-full h-full">
						<WishScrollBar>
							<div
								class="text-center whitespace-pre-line w-[240px] m-auto"
								v-safe-html="info.lyrics"></div>
						</WishScrollBar>
					</div>
				</n-carousel-item>
			</n-carousel>
		</div>
		<div
			class="flex flex-col w-full"
			:class="`${isSmallLg ? 'absolute bottom-0 left-0 px-10' : ''}`">
			<div class="flex flex-col gap-2">
				<span class="font-bold text-[18px]">
					{{ info.title }}
				</span>
				<span class="text-[#7C7D80]">{{ info.categoryName }}</span>
			</div>
			<div class="flex gap-10">
				<div
					v-if="info.musicUrl"
					@click="$emits('select', 'down', info)"
					class="flex flex-col text-[#7C7D80] items-center justify-center cursor-pointer">
					<SvgIcon
						class="text-[20px]"
						icon="tabler:cloud-download" />
					<span class="">下载</span>
				</div>
				<div
					@click="onDel"
					class="flex flex-col text-[--primaryColor] items-center justify-center cursor-pointer">
					<SvgIcon
						class="text-[22px]"
						icon="mingcute:delete-line" />
					<span class="">删除</span>
				</div>
			</div>
			<div class="flex">
				<MusicProgress
					mode="Info"
					:min="min"
					:progress="progress"
					:music-status="musicStatus"
					:play-min="activeMusicPlayMin"
					@showLyric="onUpdateCurrentIndex(1)"
					@showMusicList="$emits('showMusicList')"
					@changeMusicStatus="$emits('changeMusicStatus')"
					@changeProgress="(v) => $emits('changeProgress', v)"
					@nextMusic="$emits('nextMusic')"
					@prevMusic="$emits('prevMusic')" />
			</div>
		</div>
	</div>
</template>

<style scoped></style>
