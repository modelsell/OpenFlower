<script setup lang="ts">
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
