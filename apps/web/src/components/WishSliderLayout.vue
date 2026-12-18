<script setup lang="ts">
import {} from 'vue'
import WishScrollBar from './common/WishScrollBar.vue'
withDefaults(
	defineProps<{
		botBoxH?: string | number
		stickyTop?: boolean
		stickyTopBg?: string
	}>(),
	{
		botBoxH: 60,
		stickyTop: false,
	}
)
</script>
<template>
	<div class="wish-slider-layout w-full h-full overflow-hidden">
		<div
			class="relative overflow-hidden py-4"
			:style="{ height: `calc(100% - ${botBoxH}px)` }">
			<WishScrollBar hideBg>
				<div class="flex flex-col space-y-[25px] px-2">
					<div
						v-if="stickyTop"
						class="sticky top-[10px] z-10">
						<div class="flex p-3">
							<slot name="stickyTop" />
						</div>
					</div>
					<slot name="scrollContent" />
				</div>
			</WishScrollBar>
		</div>
		<div
			class="border-t w-full overflow-hidden dark:border-t-[#353944]"
			:style="{ height: botBoxH + 'px' }">
			<slot name="botContent" />
		</div>
	</div>
</template>
<style scoped lang="less">
//
</style>
