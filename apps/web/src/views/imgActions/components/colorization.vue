<script setup lang="ts">
import {} from 'vue'
import sliderTemplate from './sliderTemplate.vue'
import WishUpload from '@/components/common/WishUpload.vue'
import { useMessage } from 'naive-ui'
import ImgActionsApi from '@/api/imgActions'

const message = useMessage()
const fileUrl = ref<string>('')
const $emits = defineEmits<{
	(e: 'findList'): () => void
}>()

const createTask = async () => {
	if (!fileUrl.value) {
		message.error('请上传图片')
		return
	}
	await ImgActionsApi.add(fileUrl.value)
	fileUrl.value = ''
	$emits('findList')
}
</script>
<template>
	<sliderTemplate @createTask="createTask">
		<div class="flex flex-col space-y-[25px] w-full">
			<div class="flex items-center text-[#828791] text-[12px] space-x-[5px]">
				<span>上传图片</span>
				<n-tooltip>
					<template #trigger>
						<SvgIcon icon="tabler:message-report" />
					</template>
					<span>支持jpg、png、jpeg格式</span>
				</n-tooltip>
			</div>
			<div
				class="flex w-full justify-center items-center bg-[#F5F6F8] dark:bg-[#353944] h-[350px] primaryRadius cursor-pointer">
				<WishUpload
					v-model:url="fileUrl"
					:max="1"
					customStyle
					:showUpload="!fileUrl">
					<template #content>
						<div class="flex w-full h-full justify-center items-center">
							<SvgIcon
								class="text-[25px]"
								icon="tabler:cloud-upload" />
						</div>
					</template>
					<template #priview>
						<div class="flex w-full h-full justify-center items-center">
							<n-image :src="fileUrl" />
						</div>
					</template>
				</WishUpload>
			</div>
		</div>
	</sliderTemplate>
</template>
