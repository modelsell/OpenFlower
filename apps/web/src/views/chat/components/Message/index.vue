<script setup lang="ts">
import { computed, ref } from 'vue'
import { NDropdown, useMessage } from 'naive-ui'
import AvatarComponent from './Avatar.vue'
import TextComponent from './Text.vue'
import { copyText } from '@/utils/format'
import { useIconRender } from '@/hooks/useIconRender'
import { t } from '@/locales'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { SvgIcon } from '@/components/common'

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
const { isMobile } = useBasicLayout()

const { iconRender } = useIconRender()

const textRef = ref<HTMLElement>()

const asRawText = ref(props.inversion)

const messageRef = ref<HTMLElement>()

const refContentModalShow = ref(false)
const currentRefContent = ref('')
const currentRefLabel = ref('')

const handleRefClick = (ref: any) => {
    currentRefLabel.value = ref.label
    currentRefContent.value = ref.content
    refContentModalShow.value = true
}

const options = computed(() => {
	const common = [
		{
			label: t('chat.copy'),
			key: 'copyText',
			icon: iconRender({ icon: 'ri:file-copy-2-line' }),
		},
		{
			label: t('common.delete'),
			key: 'delete',
			icon: iconRender({ icon: 'ri:delete-bin-line' }),
		},
	]

	if (!props.inversion) {
		common.unshift({
			label: asRawText.value ? t('chat.preview') : t('chat.showRawText'),
			key: 'toggleRenderType',
			icon: iconRender({
				icon: asRawText.value ? 'ic:outline-code-off' : 'ic:outline-code',
			}),
		})
	}

	return common
})

function handleSelect(key: 'copyText' | 'delete' | 'toggleRenderType') {
	switch (key) {
		case 'copyText':
			copyText({ text: props.text ?? '' })
			ms.success('复制成功！')
			return
		case 'toggleRenderType':
			asRawText.value = !asRawText.value
			return
		case 'delete':
			emit('delete')
	}
}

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
	<!-- 消息主体 -->
	<div
		ref="messageRef"
		class="chat-message flex flex-col w-full"
		:class="[inversion ? 'chat-message--user items-end' : 'chat-message--assistant items-start']"
	>

        <!-- Avatar + Time Row -->
		<div class="chat-message__meta flex items-center gap-2" :class="[inversion ? 'flex-row-reverse' : 'flex-row']">
			<div class="flex-shrink-0 scale-50 origin-center">
				<AvatarComponent
                    :image="inversion"
                    :model="(info as any).model || (info as any).requestOptions?.options?.model"
                />
			</div>
            <span class="text-xs text-[#b4bbc4]">{{ dateTime }}</span>
		</div>

        <!-- Content Row -->
		<div class="chat-message__body overflow-hidden text-sm w-full">
            <!-- Reference Tags -->
            <div v-if="info.references && info.references.length > 0" class="flex flex-wrap gap-2 mb-1" :class="[inversion ? 'justify-end' : 'justify-start']">
                <div
                    v-for="(ref, index) in info.references"
                    :key="index"
                    class="flex items-center gap-1 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded text-xs font-bold text-green-600 dark:text-green-400 border border-green-100 dark:border-green-800 cursor-pointer hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
                    :title="ref.content"
                    @click="handleRefClick(ref)"
                >
                    <span class="truncate max-w-[100px]">{{ ref.label }}</span>
                </div>
            </div>

            <!-- Reference Content Modal -->
            <n-modal v-model:show="refContentModalShow" preset="card" :title="currentRefLabel" class="max-w-2xl" :bordered="false">
                <div class="max-h-[60vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed p-2">
                    {{ currentRefContent }}
                </div>
            </n-modal>

			<div class="flex gap-1" :class="[inversion ? 'justify-end user-message-bubble' : 'justify-start']">
				<TextComponent
					:info="info"
					ref="textRef"
					:inversion="inversion"
					:error="error"
					:text="text"
					:loading="loading"
					:as-raw-text="asRawText"
					:date-time="dateTime"
					:reasoning-content="info.reasoningContent"
					@regenerate="handleRegenerate"
					@copy="handleCopy"
					@delete="handleDetele"
                />
			</div>
		</div>
	</div>
	<div
		v-if="false"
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
					:info="info"
					ref="textRef"
					:inversion="inversion"
					:error="error"
					:text="text"
					:loading="loading"
					:as-raw-text="asRawText"
					@regenerate="handleRegenerate"
					@copy="handleCopy"
					@delete="handleDetele" />
				<div class="flex flex-col">
					<button
						v-if="!inversion"
						class="flex mb-2 transition text-neutral-300 hover:text-neutral-800 dark:hover:text-neutral-300"
						@click="handleRegenerate">
						<SvgIcon icon="ri:restart-line" />
					</button>
					<NDropdown
						:trigger="isMobile ? 'click' : 'hover'"
						:placement="!inversion ? 'right' : 'left'"
						:options="options"
						@select="handleSelect">
						<button
							class="transition text-neutral-300 hover:text-neutral-800 dark:hover:text-neutral-200">
							<SvgIcon icon="ri:more-2-fill" />
						</button>
					</NDropdown>
				</div>
			</div>
		</div>
	</div>
</template>
