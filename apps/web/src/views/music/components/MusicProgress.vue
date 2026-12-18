<script setup lang="ts">
import { ref, watch } from 'vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
const props = defineProps<{
	mode: 'List' | 'Info'
	min?: string
	progress?: number
	playMin?: string
	musicStatus?: boolean
	no?: boolean
}>()
const $emits = defineEmits([
	'changeProgress',
	'changeMusicStatus',
	'nextMusic',
	'prevMusic',
	'showLyric',
	'showMusicList',
])
const { isMobile, isSmallLg } = useBasicLayout()
const p = ref(0)
watch(
	() => props.progress,
	(v) => {
		v && (p.value = v)
	}
)
const changeSlider = (v: number) => {
	$emits('changeProgress', v)
	console.log('changeSlider', v)
}
</script>

<template>
	<!--  -->
	<div
		v-if="!isMobile && !isSmallLg"
		class="w-full"
		:class="`pt-[${mode == 'List' ? 0 : 60}px]`">
		<div class="flex items-center gap-3 w-[100px] float-left">
			<SvgIcon
				v-if="!no"
				class="cursor-pointer text-[20px]"
				icon="iconamoon:player-start-fill"
				@click="$emit('prevMusic')" />
			<SvgIcon
				class="text-[--primaryColor] text-[35px] cursor-pointer"
				:icon="musicStatus ? `bi:pause-fill` : `ph:play-circle-fill`"
				@click="() => $emits('changeMusicStatus')" />
			<SvgIcon
				v-if="!no"
				class="cursor-pointer text-[20px]"
				icon="iconamoon:player-end-fill"
				@click="$emit('nextMusic')" />
		</div>
		<div
			class="slider flex gap-4 items-center justify-center w-[calc(100%-100px)] float-left pt-[10px]">
			<span class="text-[12px] text-[#7B7D80] w-[40px]">{{
				playMin || '00:00'
			}}</span>
			<div class="w-[calc(100%-200px)]">
				<!-- :style="{
					width: mode == 'List' ? '650px' : '340px',
				}" -->
				<n-slider
					v-model:value="p"
					:tooltip="false"
					@update-value="changeSlider">
					<template #thumb>
						<div
							class="flex justify-center items-center w-[13px] h-[13px] rounded-[50%] bg-[--primaryColor]">
							<div class="w-[7px] h-[7px] bg-[white] rounded-[50%]" />
						</div>
					</template>
				</n-slider>
			</div>
			<span class="text-[12px] text-[#7B7D80] w-[40px]">{{ min }}</span>
		</div>
	</div>
	<div
		v-if="isMobile || isSmallLg"
		class="flex flex-col w-full">
		<div class="flex flex-col w-full gap-2">
			<div>
				<n-slider
					v-model:value="p"
					:tooltip="false"
					@update-value="changeSlider">
					<template #thumb>
						<div
							class="flex justify-center items-center w-[13px] h-[13px] rounded-[50%] bg-[--primaryColor]">
							<div class="w-[7px] h-[7px] bg-[white] rounded-[50%]" />
						</div>
					</template>
				</n-slider>
			</div>
			<div class="flex justify-between text-[13px]">
				<span class="text-[#7B7D80]">{{ playMin || '00:00' }}</span>
				<span class="text-[#7B7D80]">{{ min || '00:00' }}</span>
			</div>
			<div
				class="flex justify-between items-center w-full text-[#7B7D80] text-[20px] pt-[20px] pb-[20px]">
				<div
					class="cursor-pointer"
					@click="$emits('showLyric')">
					词
				</div>
				<div class="flex items-center gap-[40px] text-[#000] dark:text-[#fff]">
					<SvgIcon
						v-if="!no"
						class="cursor-pointer text-[25px]"
						icon="iconamoon:player-start-fill"
						@click="$emit('prevMusic')" />
					<SvgIcon
						class="text-[--primaryColor] text-[50px] cursor-pointer"
						:icon="musicStatus ? `bi:pause-fill` : `ph:play-circle-fill`"
						@click="() => $emits('changeMusicStatus')" />
					<SvgIcon
						v-if="!no"
						class="cursor-pointer text-[25px]"
						icon="iconamoon:player-end-fill"
						@click="$emit('nextMusic')" />
				</div>
				<SvgIcon
					class="cursor-pointer"
					icon="tabler:list-details"
					@click="$emits('showMusicList')" />
			</div>
		</div>
	</div>
</template>

<style scoped lang="less">
/*  */
</style>
