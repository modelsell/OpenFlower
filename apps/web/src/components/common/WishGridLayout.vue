<script setup lang="ts" generic="T">
import emptyCover from '@openflower/ui/home/assets/flower-bloom.jpg'
import WishScrollBar from './WishScrollBar.vue'
import { sliderNumProvideKey } from '@/views/imgActions/provideKeys'
import { useBasicLayout } from '@/hooks/useBasicLayout'
withDefaults(
	defineProps<{
		items?: Array<T>
		fixed?:number
		layoutType?: 'grid' | 'list'
	}>(),
	{
		items: () => [],
		fixed: undefined,
		layoutType: 'grid',
	}
)
const emits = defineEmits<{
	(e: 'touchEnd'): void
}>()
const { isMobile } = useBasicLayout()
const sliderNum = inject(sliderNumProvideKey, ref(4))
const sliderMax = ref(6)
const isCollapse = ref(true)
const loading = ref(false)
const changeShow = () => {
  isCollapse.value = !isCollapse.value
}

watch(
	() => isMobile.value,
	(val) => {
		if (val) {
			sliderMax.value = 1
			sliderNum.value = 1
		} else {
			sliderMax.value = 6
			sliderNum.value = 4
		}
	}
)
</script>
<template>
	<div
		class="w-full h-full relative p-4"
		v-if="items.length">
		<div
			class=""
			:class="[isMobile ? 'h-full' : 'h-[calc(100%-40px)] relative']">
			<WishScrollBar
				@touchEnd="$emit('touchEnd')"
				hideBg>
				<div v-if="layoutType === 'list'" class="flex flex-col w-full space-y-2">
					<div
						v-for="(item, i) in items"
						:key="i"
						class="w-full">
						<slot :item="item" />
					</div>
				</div>
				<n-grid
					v-else
					x-gap="12"
					y-gap="12"
					:cols="fixed || sliderNum">
					<n-gi
						v-for="(item, i) in items"
						:key="i">
						<slot :item="item" />
					</n-gi>
				</n-grid>
			</WishScrollBar>
		</div>
	</div>
	<div
		class="w-full h-full p-4"
		v-else>
		<div
			class="w-full h-full flex justify-center items-center flex-col">
			<slot name="empty">
			<img class="primaryRadius" :src="emptyCover" alt="" :style="{ width: isMobile ? '80%' : '30%' }" />
			<h1  class="mb-4 text-2xl font-bold mt-10">输入描述词语，开启你的创意</h1>
			<p class="mb-6 text-base text-slate-500">快去左侧输入描述词，创建你的灵感创意吧～</p>
			<NButton
				v-if="isMobile"
				type="primary"
				:loading="loading"
				@click="changeShow"
				>开始创作</NButton
			>
			</slot>
		</div>
	</div>
</template>
<style scoped lang="less">
//
</style>
