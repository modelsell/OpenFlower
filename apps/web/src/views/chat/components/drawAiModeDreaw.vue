<script setup lang="ts">
import {} from 'vue'
import WishScrollBar from '@/components/common/WishScrollBar.vue'
defineProps({
	show: Boolean,
})
const activeModel = ref(0)
const listRef = ref<HTMLElement | null>(null)
const goShowView = () => {
	if (listRef.value) {
		listRef.value.children[activeModel.value].scrollIntoView({
			// 平滑
			behavior: 'smooth',
		})
	}
}
const keyDownFn = (e: KeyboardEvent) => {
	if (e.key === 'ArrowUp') {
		if (activeModel.value > 0) {
			activeModel.value--
		}
		goShowView()
	} else if (e.key === 'ArrowDown') {
		if (activeModel.value < 9) {
			activeModel.value++
		}
		goShowView()
	}
}
onMounted(() => {
	// 监听键盘按下事件
	window.addEventListener('keydown', keyDownFn)
})
onUnmounted(() => {
	window.removeEventListener('keydown', keyDownFn)
})
</script>
<template>
	<div
		class="transition-all ease-in-out duration-500 w-full h-[80%] relative bottom-[-100%] overflow-hidden p-[15px] pb-[0px]"
		:class="show ? `drawShow` : `drawHide`">
		<WishScrollBar>
			<div
				class="p-6 flex flex-col gap-[8px]"
				ref="listRef">
				<div
					v-for="i in 10"
					:key="i"
					class="flex flex-col border-[transparent] border-[1.5px] primaryRadius p-[8px]"
					:activeModel="activeModel == i - 1"
					:class="{
						'!border-[#2749F0]': activeModel == i - 1,
					}">
					<span class="font-bold">担任创业技术律师 {{ i }}</span>
					<n-ellipsis
						:line-clamp="1"
						:tooltip="{
							width: 200,
							scrollable: true,
						}">
						<span
							>担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师担任创业技术律师</span
						>
					</n-ellipsis>
				</div>
			</div>
		</WishScrollBar>
	</div>
</template>
<style scoped lang="less">
//

.drawShow {
	animation: fadeIn 0.5s ease-in-out forwards;
}
.drawHide {
	animation: fadeOut 0.5s ease-in-out forwards;
}
@keyframes fadeIn {
	0% {
		bottom: -100%;
		background-color: transparent;
	}
	100% {
		bottom: 0;
	}
}
@keyframes fadeOut {
	0% {
		bottom: 0;
	}
	100% {
		bottom: -100%;
		background-color: transparent;
	}
}
</style>
