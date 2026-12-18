<script setup lang="ts" generic="T">
import {} from 'vue'
import WishIconButton from '@/components/common/WishIconButton.vue'
import WishScrollBar from '@/components/common/WishScrollBar.vue'
import { downloadFileSimple } from '@/utils/wishCommon'
import { useBasicLayout } from '@/hooks/useBasicLayout'

const { isMobile } = useBasicLayout()
const show = defineModel('show', {
	type: Boolean,
	default: false,
})

withDefaults(
	defineProps<{
		item: T
		downloadUrl?: string | undefined
		title?: string
		showDel?: boolean
	}>(),
	{}
)

const $emits = defineEmits<{
	(e: 'delTask', item: T): Promise<void>
	(e: 'nextAc'): void
	(e: 'prevAc'): void
}>()

const closeDraw = () => {
	show.value = false
}

</script>
<template>
	<n-drawer
		v-model:show="show"
		:placement="'bottom'"
		height="100%"
		:title="title"
		>
		<n-drawer-content
			>
			<div
				class="flex justify-between w-full relative z-10"
				:class="[isMobile ? 'flex-col' : 'h-full']">
				<div
					class="flex flex-col"
					:class="[
						isMobile ? 'w-full h-[70vh]' : 'w-[calc(100%-380px)] h-full',
					]">
					<div class="flex justify-between px-2 h-[35px] items-center">
						<div></div>
						<div class="flex space-x-[15px] items-center">
							<WishIconButton
								v-if="downloadUrl"
								@click="downloadFileSimple(downloadUrl)"
								icon="mingcute:download-line"
								secondary>
								下载
							</WishIconButton>
							<NPopconfirm
								v-if="showDel"
								@positive-click="$emits('delTask', item as T)">
								<template #trigger>
									<WishIconButton
										icon="mingcute:delete-2-line"
										secondary>
										删除
									</WishIconButton></template
								>
								确认删除吗?
							</NPopconfirm>
							<n-button v-if="title" @click="closeDraw()" secondary>
								<div class="flex items-center  cursor-pointer text-[black] dark:text-[white]">
									<SvgIcon icon="mingcute:close-fill" class="text-[18px]" />
									关闭
								</div>
							</n-button>

							<slot name="topRight"></slot>
						</div>
					</div>
					<div class="flex items-center h-full ">
						<div class="h-full w-full  flex flex-col overflow-hidden">
							<slot name="content"></slot>
						</div>
					</div>

				</div>

				<div
					class="h-full bg-[#F5F6F888] dark:bg-[#1C1E2488] primaryRadius relative"
					:class="[isMobile ? 'w-full' : 'w-[350px]']">
					<WishScrollBar>
						<slot name="rightSlider"></slot>
					</WishScrollBar>
				</div>
			</div>
			<div class="absolute top-0 left-0 w-full h-full blur-3xl z-1 opacity-50">
				<slot name="blurBg"></slot>
			</div>
		</n-drawer-content>
	</n-drawer>
</template>
<style scoped lang="less">
//
</style>
