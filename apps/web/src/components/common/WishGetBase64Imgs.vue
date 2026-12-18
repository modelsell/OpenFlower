<script setup lang="ts">
import { UploadFileInfo, useMessage } from 'naive-ui'
const props = defineProps<{
	max?: number
	msg?: string
}>()
const ms = useMessage()
const base64List = ref<string[]>([])
/* 文件列表改变 */
async function handleUpdateFileList(val: UploadFileInfo[]) {
	// 通过file属性获取文件base64
	const arr: string[] = []
	for (const item of val) {
		const { file } = item
		if (!file) continue
		const base64 = await new Promise<string>((resolve) => {
			const reader = new FileReader()
			reader.onload = (e) => {
				resolve(e.target?.result as string)
			}
			reader.readAsDataURL(file)
		})
		arr.push(base64)
	}
	base64List.value = arr
	$emit('update:base64List', arr)
}
function handleBeforeUpload(options: {
	file: UploadFileInfo
	fileList: UploadFileInfo[]
}): Promise<boolean> {
	return new Promise((resolve, reject) => {
		const { file } = options
		if (!file.file) return resolve(false)
		const { size, type } = file.file
		/* 如果类型不是png或者jpg jpeg告诉不能上传 */
		if (type !== 'image/png' && type !== 'image/jpg' && type !== 'image/jpeg') {
			ms.error('只能上传png/jpg/jpeg格式的图片')
			return resolve(false)
		}
		/* 如果图片大于300k 提示太大 */
		if (size > 5000 * 1024) {
			ms.error('图片大小不能超过5mb')
			return resolve(false)
		}
		return resolve(true)
	})
}
const $emit = defineEmits(['update:base64List'])
</script>
<template>
	<NUpload
		:on-before-upload="handleBeforeUpload"
		:on-update:file-list="handleUpdateFileList"
		:max="props.max || 1"
		list-type="image-card">
		<div class="flex flex-col items-center gap-2 text-[#7B7D80]">
			<SvgIcon
				class="text-[25px]"
				icon="tabler:cloud-upload" />
			<div v-if="msg">{{ msg }}</div>
		</div>
	</NUpload>
</template>
<style scoped lang="less">
/*  */
</style>
