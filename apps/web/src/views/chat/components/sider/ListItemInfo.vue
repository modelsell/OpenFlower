<script setup lang="ts">
import { useChatStore, useGlobalStoreWithOut } from '@/store'
import {} from 'vue'
import { wishRenderIcon } from '@/helper'
import { useDialog } from 'naive-ui'
const chatStore = useChatStore()
const dialog = useDialog()
interface Props {
	dataSources?: Chat.ChatState['groupList']
	title?: string
	item: Chat.GroupInfo
}
interface Emit {
	(ev: 'update', group: Chat.History, isEdit: boolean): void
	(ev: 'delete', group: Chat.History): void
	(ev: 'sticky', group: Chat.History): void
	(ev: 'select', group: Chat.History): void
}

const useGlobalStore = useGlobalStoreWithOut()
const emit = defineEmits<Emit>()
const props = defineProps<Props>()

/* 判断是不是当前选中 */
function isActive(uuid: number) {
	return chatStore.active === uuid
}
async function handleSelect(group: Chat.History) {
	emit('select', group)
}
const opthandleSelect = (key: string) => {
	switch (key) {
		case 'sticky':
			handleSticky(props.item)
			break
		case 'del':
			dialog.warning({
				title: '删除对话组',
				content: '确定删除该对话组吗？',
				positiveText: '确定',
				negativeText: '取消',
				onPositiveClick: () => {
					handleDelete(props.item)
				},
			})
			break
	}
}
async function handleDelete(
	params: Chat.History,
	event?: MouseEvent | TouchEvent
) {
	event?.stopPropagation()
	emit('delete', params)
}
async function handleSticky(group: Chat.History, event?: MouseEvent) {
	event?.stopPropagation()
	await chatStore.updateGroupInfo({
		isSticky: !group.isSticky,
		groupId: group.uuid,
	})
	await chatStore.queryMyGroup()
}
</script>
<template>
	<div
		class="chat-session new-toast flex justify-between relative items-center cursor-pointer"
		:class="[
			isActive(item.uuid) && 'is-active',
			item.isSticky && 'active',
		]"
		:key="`${item.uuid}`"
		@click="handleSelect(item)">
		<div class="chat-session__content flex min-w-0 items-center gap-2">
			<SvgIcon
				v-if="!item.appLogo"
				class="chat-session__icon"
				icon="tabler:message-2" />
			<img
				class="w-[30px] h-[30px]"
				v-else
				:src="item.appLogo" />
			<n-ellipsis class="chat-session__title">{{ item.title }}</n-ellipsis>
		</div>
		<div class="chat-session__actions flex gap-1 icon">
			<SvgIcon
				@click.stop="useGlobalStore.updateModelDialog(true)"
				class="cursor-pointer"
				:icon="'jam:write-f'" />
			<n-dropdown
				trigger="hover"
				:options="[
					{
						label: item.isSticky ? '取消置顶' : '置顶',
						key: 'sticky',
						icon: item.isSticky
							? wishRenderIcon('ri:unpin-line')
							: wishRenderIcon('ri:pushpin-2-line'),
					},
					{
						label: '删除',
						key: 'del',
						icon: wishRenderIcon('ic:outline-delete'),
					},
				]"
				@select="opthandleSelect">
				<SvgIcon
					class="cursor-pointer text-[15px]"
					:icon="
						item.isSticky ? 'ri:pushpin-2-line' : 'icon-park-outline:more-three'
					" />
			</n-dropdown>
		</div>
	</div>
</template>
<style scoped lang="less">
/*  */

.active {
	color: var(--primaryColor) !important;
	background: var(--buttonTeritaryColor) !important;
	.icon {
		right: 0 !important;
	}
}

.new-toast {
	border-color: transparent;

	&:hover .icon {
		right: 0;
	}

	.icon {
		position: relative;
		right: -100px;
		transition: all 0.5s ease-in-out;
	}
}
</style>
