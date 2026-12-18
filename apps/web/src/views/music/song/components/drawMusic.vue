<script setup lang="ts">
import {} from 'vue'
import useMusic from '@/useHooks/useMusic'
import WishDrivider from '@/components/common/WishDrivider.vue'
import WishDrawCardLayout from '@/components/common/WishDrawCardLayout.vue'
import ImgLyric from '@/views/music/components/ImgLyric.vue'

const show = defineModel('show', {
	type: Boolean,
	default: false,
})
const props = defineProps<{
	item: Tp.MusicInfo | undefined
	list: Tp.MusicInfo[]
}>()
const $emits = defineEmits<{
	(e: 'parseData', data: Tp.MusicInfo): any
	(e: 'delTask', data: Tp.MusicInfo): any
}>()

const {
	musicStatus,
	musicProgress,
	musicMin,
	musicPlayMin,
	musicSrc,
	changeProgress,
} = useMusic()

const activeMusicIndex = ref<undefined | number>()
const activeMusicInfo = computed(() => {
	const index = activeMusicIndex.value
	if (index === undefined) return undefined
	return props.list[index]
})

watchEffect(() => {
	const item = props.item
	if (!item) return
	const index = props.list.findIndex((v) => v.id === item.id)
	activeMusicIndex.value = index
})

watchEffect(() => {
	const musicInfo = activeMusicInfo.value
	if (!musicInfo) return
	musicSrc.value = musicInfo.musicUrl
})

onMounted(() => {
	console.log('item', props.item)
})
const nextAc = () => {
	const index = activeMusicIndex.value
	if (index === undefined) return
	let nextIndex = index + 1
	if (nextIndex >= props.list.length) nextIndex = 0
	activeMusicIndex.value = nextIndex
}
const prevAc = () => {
	const index = activeMusicIndex.value
	if (index === undefined) return
	let prevIndex = index - 1
	if (prevIndex < 0) prevIndex = props.list.length - 1
	activeMusicIndex.value = prevIndex
}
</script>
<template>
	<WishDrawCardLayout
		v-model:show="show"
		title="我的音乐"
		:item="activeMusicInfo"
		:download-url="activeMusicInfo?.musicUrl"
		show-del
		@nextAc="nextAc"
		@prevAc="prevAc"
		@del-task="activeMusicInfo && $emits('delTask', activeMusicInfo)">
		<template
			#content
			v-if="activeMusicInfo">
			<div class="h-full w-full relative">
				<div
					class="absolute blur-[15px] top-0 left-0 right-0 bottom-0 z-0"
					:style="{
						backgroundImage: `url(${activeMusicInfo.imageUrl})`,
					}"></div>
				<div class="h-[calc(100%-100px)] relative overflow-hidden">
					<div class="pt-[50px] h-full">
						<ImgLyric
							:activeMusicInfo="activeMusicInfo"
							mode="Info"
							lyric />
					</div>
				</div>
				<div class="h-[100px] relative p-4 w-[80%] m-auto">
					<div class="flex items-center text-[#fff]">
						<div class="w-[20px] cursor-pointer">
							<SvgIcon
								v-if="!musicStatus"
								icon="mingcute:play-fill"
								@click="musicStatus = true" />
							<SvgIcon
								v-else
								icon="mingcute:pause-fill"
								@click="musicStatus = false" />
						</div>
						<div class="w-[calc(100%-20px)] flex justify-between">
							<div class="w-[40px]">{{ musicPlayMin || '00:00' }}</div>
							<div class="w-[calc(100%-100px)] flex items-center">
								<n-slider
									:step="1"
									v-model:value="musicProgress"
									:on-update:value="changeProgress"
									:format-tooltip="(val) => parseInt(val + '')">
									<template #thumb> &nbsp; </template>
								</n-slider>
							</div>
							<div class="w-[40px]">{{ musicMin || '00:00' }}</div>
						</div>
					</div>
				</div>
			</div>
		</template>
		<template
			#rightSlider
			v-if="activeMusicInfo">
			<div
				class="flex flex-col px-[10px] pt-[10px] space-y-[15px] text-[#000] dark:text-[#fff]">
				<div class="flex items-center h-[40px] w-full">音乐信息</div>
				<WishDrivider />
				<div class="flex text-[12px] flex-col space-y-[10px]">
					<span class="text-[#757B86]">创意描述</span>
					<span class="whitespace-pre-line">{{ activeMusicInfo?.lyrics }}</span>
					<WishDrivider />
				</div>
				<div class="flex text-[12px] flex-col space-y-[10px]">
					<div class="flex justify-between">
						<span class="text-[#757B86]">创意参数</span>
						<span>{{ activeMusicInfo?.chnCatName }}</span>
					</div>
					<div class="flex justify-between">
						<span class="text-[#757B86]">创意工具名称</span>
						<span>音乐</span>
					</div>
					<WishDrivider />
				</div>
				<n-button type="primary">
					<span
						class="font-bold"
						@click="$emits('parseData', activeMusicInfo)"
						>复用参数</span
					>
				</n-button>
			</div>
		</template>
	</WishDrawCardLayout>
</template>
<style scoped lang="less">
//
</style>
