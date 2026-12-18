<script setup lang="ts">
import {} from 'vue'
import { useAppStore } from '@/store'
defineProps<{
	iconSize: number
}>()

const appStore = useAppStore()
const darkMode = computed(() => appStore.theme === 'dark')
const renderIcon = [
	{
		type: 'light',
		icon: 'mingcute:sun-line',
	},
	{
		type: 'dark',
		icon: 'mingcute:moon-stars-line',
	},
]
</script>
<template>
	<div class="flex gap-[8px] relative items-center">
		<!--  -->
		<div
			class="absolute bg-[white] dark:bg-[#1C1E24] z-[0] primaryRadius left-[-3.8px]"
			:class="{
				sunToMoon: darkMode,
				moonToSun: !darkMode,
			}"
			:style="{
				width: `${iconSize + 8}px`,
				height: `${iconSize + 8}px`,
			}"></div>
		<div
			class="relative z-[1]"
			v-for="(tar, index) in renderIcon"
			:key="index">
			<SvgIcon
				:icon="tar.icon"
				:class="`text-[${iconSize}px]`" />
		</div>
	</div>
</template>
<style scoped lang="less">
//
.sunToMoon {
	animation: sunToMoon 0.3s ease-in-out forwards;
}
.moonToSun {
	animation: moonToSun 0.3s ease-in-out forwards;
}
@keyframes sunToMoon {
	0% {
		left: -3.8px;
	}
	100% {
		left: 22.2px;
	}
}
@keyframes moonToSun {
	0% {
		left: 22.2px;
	}
	100% {
		left: -3.8px;
	}
}
</style>
