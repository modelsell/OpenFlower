<script setup lang="ts">
import { defineModel } from 'vue'
import { sliderNumProvideKey } from '@/views/imgActions/provideKeys'

const sliderNum = inject(sliderNumProvideKey, ref(4))
const sliderMax = defineModel('sliderMax', {
	type: Number,
	default: 6,
})
</script>
<template>
	<div class="flex items-center gap-4 py-2">
		<SvgIcon icon="tabler:layout-filled" />
		<div class="flex items-center gap-[10px] text-[20px]">
			<SvgIcon
				class="cursor-pointer"
				icon="iconamoon:sign-minus-bold"
				@click="--sliderNum" />
			<n-slider
				v-model:value="sliderNum"
				class="!w-[100px]"
				:min="1"
				:max="sliderMax">
				<template #thumb>
					<div
						class="flex justify-center items-center w-[13px] h-[13px] rounded-[50%] bg-[--primaryColor]">
						<div class="w-[7px] h-[7px] bg-[white] rounded-[50%]" />
					</div>
				</template>
			</n-slider>
			<SvgIcon
				class="cursor-pointer"
				icon="iconamoon:sign-plus-bold"
				@click="++sliderNum" />
		</div>
	</div>
</template>
<style scoped lang="less">
//
</style>
