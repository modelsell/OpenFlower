<script setup lang="ts">
import {} from 'vue'
defineProps<{
	noticeInfo?: Tp.NoticeRsp
	stickyId?: number
	showClose?: boolean
}>()
const $emits = defineEmits<{
	(e: 'close'): void
}>()
</script>
<template>
	<div v-if="noticeInfo && stickyId">
		<div class="p-6 py-6 flex flex-col space-y-[20px] relative">
			<div class="flex flex-col space-y-[10px]">
				<div class="flex items-center space-x-[10px]">
					<n-tag
						type="primary"
						round
						v-if="noticeInfo?.id == stickyId">
						<SvgIcon icon="dashicons:sticky" />
					</n-tag>
					<div
						class="flex space-x-[10px]"
						v-if="noticeInfo?.tags">
						<n-tag
							v-for="(tag, i) in noticeInfo?.tags.split(',')"
							:key="i"
							type="primary"
							size="medium"
							:round="true"
							>{{ tag }}</n-tag
						>
					</div>
					<span class="text-[20px]">{{ noticeInfo?.title }}</span>
				</div>
				<span>{{ noticeInfo?.createdAt }}</span>
				<span class="p-4">
					<span v-safe-html="noticeInfo?.content"></span>
				</span>
			</div>
		</div>
	</div>
</template>
<style scoped lang="less">
//
</style>
