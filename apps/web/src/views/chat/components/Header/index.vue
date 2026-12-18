<script lang="ts" setup>
import { computed, nextTick, ref } from 'vue'
import {
	NButton,
	NPopover,
	NPopselect,
	NSlider,
	NTooltip,
	NSpin,
	useMessage,
	useDialog,
} from 'naive-ui'
import { useUsingContext } from '../../hooks/useUsingContext'
import { SvgIcon } from '@/components/common'
import {
	useAppStore,
	useChatStore,
	useGlobalStoreWithOut,
	useAuthStore,
} from '@/store'
import { useBasicLayout } from '@/hooks/useBasicLayout'
const authStore = useAuthStore()

import type { Theme } from '@/store/modules/app/helper'
defineProps<Props>()

const emit = defineEmits<Emit>()
const dialog = useDialog()

const { usingContext, toggleUsingContext } = useUsingContext()

interface Props {
	usingContext: boolean
	isEmbedded?: boolean
}

interface Emit {
	(ev: 'export'): void
	(ev: 'toggleUsingContext'): void
	(ev: 'clear'): void
	(ev: 'scrollBtn'): void
	(ev: 'toggleHistory'): void
	(ev: 'newChat'): void
    (ev: 'close'): void
}
const ms = useMessage()
const marks = ref({
	0: '死板',
	0.1: '专业',
	0.2: '准确',
	0.8: '平衡',
	1: '创造性',
	1.3: '离谱',
	1.6: '荒谬',
})
const themeOptions: { label: string; key: Theme; icon: string }[] = [
	{
		label: 'Auto',
		key: 'auto',
		icon: 'ri:contrast-line',
	},
	{
		label: 'Light',
		key: 'light',
		icon: 'ri:sun-foggy-line',
	},
	{
		label: 'Dark',
		key: 'dark',
		icon: 'ri:moon-foggy-line',
	},
]

const modelName = computed(() => {
	if (!chatStore.activeConfig) return
	const { modelTypeInfo, modelInfo } = chatStore.activeConfig
	if (!modelTypeInfo || !modelInfo) return
	return `${modelTypeInfo?.label} / ${modelInfo.modelName}`
})

const appStore = useAppStore()
const chatStore = useChatStore()
const useGlobalStore = useGlobalStoreWithOut()

const collapsed = computed(() => appStore.siderCollapsed)
const currentChatHistory = computed(() => chatStore.getChatByGroupInfo())

const { isMobile } = useBasicLayout()
const theme = computed(() => appStore.theme)

const historyOptions = computed(() => {
	return chatStore.groupList.map((item) => {
		return {
			label: item.title,
			value: item.uuid,
		}
	})
})

const showHistory = ref(false)
const switchingHistory = ref<number | null>(null)

const handleHistoryClick = async (uuid: number) => {
	if (switchingHistory.value) return
	switchingHistory.value = uuid
	try {
		await chatStore.setActiveGroup(uuid)
		showHistory.value = false
	} finally {
		switchingHistory.value = null
	}
}

const handleHistorySelect = (val: number) => {
	chatStore.setActiveGroup(val)
}

function handleUpdateCollapsed() {
	appStore.setSiderCollapsed(!collapsed.value)
}

function onScrollToTop() {
	const scrollRef = document.querySelector('#scrollRef')
	if (scrollRef) nextTick(() => (scrollRef.scrollTop = 0))
}

function handleExport() {
	emit('export')
}

function handleClear() {
	emit('clear')
}

function handleScrollBtm() {
	emit('scrollBtn')
}

function handleOpenModelDialog() {
	if (useGlobalStore.isChatIn) {
		return ms.warning('请等待聊天结束后修改模型信息！')
	}
	useGlobalStore.updateModelDialog(true)
}
const isLogin = computed(() => authStore.isLogin)

/* 删除对话组 */
async function handleDelete(params: Chat.History) {
	event?.stopPropagation()
	await chatStore.deleteGroup(params)
	await chatStore.queryMyGroup()

	if (isMobile.value) appStore.setSiderCollapsed(true)
}
const acDel = () => {
	dialog.warning({
		title: '删除对话组',
		content: '确定删除当前对话组吗？',
		positiveText: '确定',
		negativeText: '取消',
		onPositiveClick: () => {
			const params = chatStore.activeConfig
			if (!params) return
			handleDelete(params)
		},
	})
}
</script>

<template>
	<header
		class="chat-header sticky top-0 left-0 right-0 z-30">
		<div
			class="chat-header__inner relative flex items-center justify-center min-w-0 overflow-hidden">
			<div class="max-w-screen-4xl flex w-full h-full items-center px-4">
				<!-- <div
					v-if="isMobile"
					class="flex items-center">
					<button
						class="flex items-center justify-center w-11 h-11"
						@click="handleUpdateCollapsed">
						<SvgIcon
							v-if="collapsed"
							class="text-2xl"
							icon="ri:align-justify" />
						<SvgIcon
							v-else
							class="text-2xl"
							icon="ri:align-right" />
					</button>
				</div> -->
				<!-- pc -->
				<div class="flex justify-between items-center h-full w-full">
					<div class="flex-1 flex ele-drag items-center h-full">
						<div class="chat-header__title flex flex-col px-4">
							<h1
								class="w-[200px] font-bold pr-6 overflow-hidden cursor-pointer select-none text-ellipsis whitespace-nowrap"
								@dblclick="onScrollToTop">
								{{ currentChatHistory?.title ?? '' }}
							</h1>
							<div v-if="modelName && isMobile">
								{{ modelName.split('/')[1].trim() }}
							</div>
						</div>
					</div>
					<div
					class="chat-header__actions flex items-center">
						<div
							v-if="isEmbedded"
							class="chat-header__action flex items-center gap-2 cursor-pointer"
							@click="emit('newChat')">
							<NTooltip trigger="hover">
								<template #trigger>
									<div>
										<SvgIcon
											class="text-[18px]"
											icon="material-symbols:add-circle-outline" />
									</div>
								</template>
								新建对话
							</NTooltip>
						</div>
						<div
							v-if="isEmbedded"
							class="chat-header__action flex items-center gap-2 cursor-pointer">
							<NPopover
								v-model:show="showHistory"
								trigger="click"
								placement="bottom"
								style="padding: 0">
								<template #trigger>
									<div>
										<NTooltip trigger="hover">
											<template #trigger>
												<div>
													<SvgIcon
														class="text-[18px]"
														icon="material-symbols:history" />
												</div>
											</template>
											历史记录
										</NTooltip>
									</div>
								</template>
								<div class="w-[300px] max-h-[300px] overflow-y-auto p-1">
									<div
										v-for="item in chatStore.groupList"
										:key="item.uuid"
										class="group flex items-center justify-between p-2 hover:bg-[#f3f3f5] dark:hover:bg-[#333] cursor-pointer rounded transition-colors text-sm"
										:class="{
											'text-[--primaryColor]': item.uuid === chatStore.active,
										}"
										@click="handleHistoryClick(item.uuid)">
										<span class="truncate flex-1 pr-2">{{ item.title }}</span>
										<NSpin
											v-if="switchingHistory === item.uuid"
											size="small" />
                                        <div
                                            v-else
                                            class="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                                            @click.stop="handleDelete(item)"
                                        >
                                            <SvgIcon icon="mingcute:delete-2-line" class="text-gray-500" />
                                        </div>
									</div>
								</div>
							</NPopover>
						</div>
						<div
							class="chat-header__action flex items-center gap-2 cursor-pointer"
							@click="useGlobalStore.updateModelDialog(true)">
							<NTooltip trigger="hover">
								<template #trigger>
									<div>
										<SvgIcon
											class="text-[15px]"
											icon="mingcute:settings-6-line" />
									</div>
								</template>
								模型设置
							</NTooltip>
						</div>

						<div
							class="chat-header__action flex items-center gap-2 cursor-pointer"
							@click="handleClear">
							<NTooltip trigger="hover">
							<template #trigger>
							<div>
								<SvgIcon
									class="text-[15px]"
									icon="mingcute:brush-3-line" />
							</div>
							</template>
								清空会话
							</NTooltip>
						</div>
						<div
							class="chat-header__action flex items-center gap-2 cursor-pointer"
							@click="emit('close')">
							<NTooltip trigger="hover">
								<template #trigger>
									<div>
										<SvgIcon
											class="text-[18px]"
											icon="ri:close-fill" />
									</div>
								</template>
								关闭
							</NTooltip>
						</div>
						<div
							class="flex items-center gap-2 cursor-pointer"
							@click="acDel">
							<!-- <div>
								<SvgIcon
									class="text-[15px]"
									icon="mingcute:delete-2-line" />
							</div> -->
						</div>
					</div>
					<div
						class="flex items-center space-x-2"
						v-if="false">
						<NTooltip
							trigger="hover"
							:disabled="isMobile">
							<template #trigger>
								<button
									class="flex h-8 w-8 items-center justify-center rounded border transition hover:bg-[#eef0f3] dark:border-neutral-700 dark:hover:bg-[#33373c]"
									@click="toggleUsingContext">
									<span
										class=""
										:class="{
											'text-[--primaryColor]': usingContext,
											'text-[#a8071a]': !usingContext,
										}">
										<SvgIcon
											class="text-lg"
											style="width: 1em; height: 1em"
											icon="ri:chat-history-line" />
									</span>
								</button>
							</template>
							上下文状态
						</NTooltip>

						<NPopover
							v-if="isMobile"
							trigger="click">
							<template #trigger>
								<button
									class="flex h-8 w-8 items-center justify-center rounded border transition hover:bg-[#eef0f3] dark:border-neutral-700 dark:hover:bg-[#33373c]">
									<span class="text-base text-slate-500 dark:text-slate-400">
										<SvgIcon icon="fluent:dark-theme-24-regular" />
									</span>
								</button>
							</template>
							<div>
								<div class="flex items-center gap-4">
									<template
										v-for="item of themeOptions"
										:key="item.key">
										<NButton
											size="small"
											:type="item.key === theme ? 'info' : undefined"
											@click="appStore.setTheme(item.key)">
											<template #icon>
												<SvgIcon :icon="item.icon" />
											</template>
										</NButton>
									</template>
								</div>
							</div>
						</NPopover>

						<NTooltip
							trigger="hover"
							:disabled="isMobile">
							<template #trigger>
								<button
									class="flex h-8 w-8 items-center justify-center rounded border transition hover:bg-[#eef0f3] dark:border-neutral-700 dark:hover:bg-[#33373c]"
									@click="handleExport">
									<span class="text-base text-slate-500 dark:text-slate-400">
										<SvgIcon
											icon="material-symbols:sim-card-download-outline-rounded" />
									</span>
								</button>
							</template>
							导出本页为图片
						</NTooltip>
						<NTooltip
							trigger="hover"
							:disabled="isMobile">
							<template #trigger>
								<button
									class="flex h-8 w-8 items-center justify-center rounded border transition hover:bg-[#eef0f3] dark:border-neutral-700 dark:hover:bg-[#33373c]"
									@click="handleClear">
									<span class="text-base text-slate-500 dark:text-slate-400">
										<SvgIcon icon="material-symbols:delete-outline" />
									</span>
								</button>
							</template>
							删除本页内容
						</NTooltip>
						<NTooltip
							trigger="hover"
							:disabled="isMobile">
							<template #trigger>
								<button
									class="flex h-8 w-8 items-center justify-center rounded border transition hover:bg-[#eef0f3] dark:border-neutral-700 dark:hover:bg-[#33373c]"
									@click="handleScrollBtm">
									<span class="text-base text-slate-500 dark:text-slate-400">
										<SvgIcon icon="material-symbols:keyboard-arrow-down" />
									</span>
								</button>
							</template>
							滚动到底部
						</NTooltip>
					</div>
				</div>
			</div>
		</div>
		<!-- <NPopover :show="showModelPopover">
      <template #trigger> -->
		<div
			v-if="false"
		class="absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap cursor-pointer select-none rounded-b-md border bg-white px-4 dark:border-neutral-700 dark:bg-[#111114] flex items-center hover:text-[--primaryColor] transition"
			@click="handleOpenModelDialog">
			<SvgIcon
				class="text-base mr-2"
				icon="fluent:flash-sparkle-20-regular" />
			{{ modelName }}
			<SvgIcon
				class="text-2xl"
				:icon="
					useGlobalStore.modelDialog
						? 'ri:arrow-down-s-line'
						: 'ri:arrow-right-s-line'
				" />
		</div>
		<!-- </template>
      <template #header>
        <span class="cursor-pointer hover:text-[--primaryColor]" @click="handleChangeMode(3)">
          GPT-3.5
        </span>
      </template>
      <span class="cursor-pointer hover:text-[--primaryColor]" @click="handleChangeMode(4)">
        GPT-4.0
      </span>
    </NPopover> -->
	</header>
</template>
