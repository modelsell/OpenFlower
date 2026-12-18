<script setup lang="ts">
import { useChatStore } from '@/store'
import { debounce } from '@/utils/functions/debounce'
import ListItemInfo from './ListItemInfo.vue'

interface Props {
	dataSources?: Chat.ChatState['groupList']
	title?: string
}
interface Emit {
	(ev: 'update', group: Chat.History, isEdit: boolean): void
	(ev: 'delete', group: Chat.History): void
	(ev: 'sticky', group: Chat.History): void
	(ev: 'select', group: Chat.History): void
}
const props = defineProps<Props>()
const emit = defineEmits<Emit>()

const list = ref<any>(props.dataSources || [])
watch(
	() => props.dataSources,
	(newVal) => {
		list.value = newVal
	}
)

const chatStore = useChatStore()

async function handleSelect(group: Chat.History) {
	emit('select', group)
}

/* 删除对话组 */
async function handleDelete(
	params: Chat.History,
	event?: MouseEvent | TouchEvent
) {
	event?.stopPropagation()
	emit('delete', params)
}

const handleDeleteDebounce = debounce(handleDelete, 600)

/* 修改对话组title */
async function updateGroupInfo(params: Chat.History) {
	const { uuid, title } = params
	params.isEdit = false
	await chatStore.updateGroupInfo({ groupId: uuid, title })
	await chatStore.queryMyGroup()
}

/* 修改对话组信息 */
async function handleEnter(params: Chat.History, event: KeyboardEvent) {
	event?.stopPropagation()
	if (event.key === 'Enter') updateGroupInfo(params)
}

/* 保存修改的对话信息 */
function handleSave(params: Chat.History, event: KeyboardEvent) {
	event?.stopPropagation()
	updateGroupInfo(params)
}
</script>

<template>
	<!-- 标题 -->
	<p
		class="mb-2 text-xs text-neutral-400 font-bold"
		v-if="props.title">
		{{ props.title }} <span class="ml-1">({{ dataSources?.length }})</span>
	</p>
	<!-- 渲染列表 -->
	<ListItemInfo
		v-for="item in list"
		:item="item"
		:key="item.uuid"
		@delete="handleDeleteDebounce"
		@select="handleSelect" />
</template>
<style lang="less" scoped></style>
