<script setup lang="ts">
import { ref } from 'vue'
import { useMessage } from 'naive-ui'
import AvatarComponent from './Avatar.vue'
import TextComponent from '../Message/Text.vue'
import { copyText } from '@/utils/format'

interface Props {
	dateTime?: string
	text?: string
	inversion?: boolean
	error?: boolean
	loading?: boolean
	info: Tp.Chat
}

interface Emit {
	(ev: 'regenerate'): void
	(ev: 'delete'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emit>()
const ms = useMessage()



const asRawText = ref(props.inversion)

const messageRef = ref<HTMLElement>()

function handleDetele() {
	emit('delete')
}

function handleCopy() {
	copyText({ text: props.text ?? '' })
	props.text && ms.success('复制成功！')
}

function handleRegenerate() {
	messageRef.value?.scrollIntoView()
	emit('regenerate')
}
</script>

<template>
	<div
		ref="messageRef"
		class="flex w-full mb-6 overflow-hidden items-start"
		:class="[{ 'flex-row-reverse': inversion }]">
		<div
			class="flex items-center justify-center flex-shrink-0 mt-1"
			:class="[inversion ? 'ml-2' : 'mr-2']">
			<AvatarComponent :image="inversion" />
		</div>
		<div
			class="overflow-hidden text-sm"
			:class="[inversion ? 'items-end' : 'items-start']">
			<div
				class="flex items-end gap-1 mt-2"
				:class="[inversion ? 'flex-row-reverse' : 'flex-row']">
				<TextComponent
					isColumn
					:info="info"
					:date-time="dateTime"
					:inversion="inversion"
					:error="error"
					:text="text"
					:loading="loading"
					:as-raw-text="asRawText"
					@regenerate="handleRegenerate"
					@copy="handleCopy"
					@delete="handleDetele" />
			</div>
		</div>
	</div>
</template>
