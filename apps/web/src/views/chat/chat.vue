<script setup lang="ts">
import { computed, watch, onMounted } from 'vue'
import Sider from './components/sider/index.vue'
import ChatBase from './chatBase.vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { useAppStore, useAuthStore, useChatStore } from '@/store'
import emptyChat from './components/emptyChat/index.vue'
import { useRoute, useRouter } from 'vue-router'
import { createDoubleFn } from '@/utils/wishCommon'
import WishLayoutSilder from '@/components/common/WishLayoutSilder.vue'
import CreationStudioShell from '@/components/creation/CreationStudioShell.vue'

const route = useRoute()
const router = useRouter()
const chatStore = useChatStore()
const authStore = useAuthStore()
const { isMobile } = useBasicLayout()
const isLogin = computed(() => authStore.isLogin)
const dataSources = computed(() => chatStore.groupList)
const appId = computed(() => route.query.appId as string)

watch(isLogin, async (newVal, oldVal) => {
	if (newVal && !oldVal) await chatStore.queryMyGroup()
})

const getMobileClass = computed(() => {
	if (isMobile.value) return ['rounded-none', 'shadow-none']
	return ['primaryRadius', 'shadow-md', 'dark:border-neutral-800']
})

/* 有appId的特殊处理 */
async function handleAppId(appId: string) {
  console.log('handleAppId', appId)
  const id = +appId
  router.push('/chat')
	// 判断列表是否已经创建
	const isHasGroup = chatStore.groupList.find((item: any) => item.appId === id)
	console.log('isHasGroup', chatStore.groupList, isHasGroup)
	if (!isHasGroup) {
		await chatStore.addNewChatGroup(id)
		await chatStore.queryMyGroup()
	} else {
		await chatStore.setActiveGroup(isHasGroup.uuid)
	}
}
const isShowAide = ref(false)
const upAppId = ref('')
const doubleAppId = createDoubleFn(() => {
	if (appId.value && appId.value !== upAppId.value) {
		console.log('route.query.appId', route.query.appId, upAppId.value)
		isShowAide.value = true
		upAppId.value = appId.value
		handleAppId(appId.value)
	}
}, 1)
/* 当前对话组的详细信息 */
const activeGroupInfo = computed(() => {
	const info = chatStore.groupList.find(
		(item: any) => item.uuid === chatStore.active
	)
	return info
})

watchEffect(() => {
	if (activeGroupInfo.value?.appId) {
		isShowAide.value = true
	} else {
		isShowAide.value = false
	}
})

onMounted(async () => {
	doubleAppId()
})
</script>

<template>
	<CreationStudioShell title="AI 对话" :show-panel="false" :show-toolbar="false">
		<template #content>
	<div class="chat-creation-workspace h-full transition-all">
		<div
			class="h-full overflow-hidden"
			:class="getMobileClass">
			<WishLayoutSilder :width="300">
				<template #slider>
					<Sider
						class="h-full"
						:isShowAide="isShowAide" />
				</template>
				<template #content>
					<ChatBase v-if="dataSources.length" />
					<emptyChat v-if="!dataSources.length" />
				</template>
			</WishLayoutSilder>
		</div>
	</div>
		</template>
	</CreationStudioShell>
</template>

<style scoped>
.chat-creation-workspace {
	--chat-bg: #141414;
	--chat-sidebar: #181818;
	--chat-surface: #242424;
	--chat-surface-hover: #292929;
	--chat-border: rgba(255, 255, 255, 0.08);
	--chat-border-strong: rgba(255, 255, 255, 0.16);
	--chat-text: #f5f5f5;
	--chat-muted: #8f8f8f;
	--chat-accent: #edcf83;
	color: var(--chat-text);
	background: var(--chat-bg);
}
.chat-creation-workspace :deep(.n-layout),
.chat-creation-workspace :deep(.n-layout-scroll-container),
.chat-creation-workspace :deep(.n-layout-sider),
.chat-creation-workspace :deep(.n-layout-sider-scroll-container) { background: var(--chat-sidebar) !important; }
.chat-creation-workspace :deep(.n-layout-sider) { border-right: 1px solid var(--chat-border); }
.chat-creation-workspace :deep(.n-button--primary-type) { color: #080808 !important; background: var(--chat-accent) !important; border-color: var(--chat-accent) !important; }
.chat-creation-workspace :deep(.n-input),
.chat-creation-workspace :deep(.n-base-selection) { background: var(--chat-bg) !important; border-color: var(--chat-border) !important; }

.chat-creation-workspace :deep(.chat-sidebar) {
	height: 100%;
	color: var(--chat-text);
	background: var(--chat-sidebar);
}
.chat-creation-workspace :deep(.chat-sidebar__main) { gap: 0; }
.chat-creation-workspace :deep(.chat-sidebar__heading) { min-height: 52px; }
.chat-creation-workspace :deep(.chat-sidebar__eyebrow) {
	display: block;
	margin-bottom: 3px;
	color: #686868;
	font-size: 9px;
	font-weight: 700;
	letter-spacing: .16em;
}
.chat-creation-workspace :deep(.chat-sidebar__heading h2) { margin: 0; color: #fff; font-size: 18px; font-weight: 650; letter-spacing: -.02em; }
.chat-creation-workspace :deep(.chat-sidebar__new) { width: 38px; height: 38px; padding: 0; border-radius: 7px !important; font-size: 19px; }
.chat-creation-workspace :deep(.chat-sidebar__search-input) {
	height: 40px;
	border: 1px solid var(--chat-border) !important;
	border-radius: 7px !important;
	background: var(--chat-bg) !important;
}
.chat-creation-workspace :deep(.chat-sidebar__search-input:focus-within) { border-color: var(--chat-accent) !important; box-shadow: 0 0 0 2px rgba(237,207,131,.1); }
.chat-creation-workspace :deep(.chat-sidebar__section-label) { padding: 2px 3px 8px; color: #666; font-size: 10px; font-weight: 700; letter-spacing: .1em; }
.chat-creation-workspace :deep(.chat-sidebar__list) { margin: 0 -3px; }
.chat-creation-workspace :deep(.chat-session-list .n-scrollbar-content) { padding: 0 3px 10px; }
.chat-creation-workspace :deep(.chat-session) {
	min-height: 48px;
	margin-bottom: 4px;
	padding: 8px 9px;
	border: 1px solid transparent;
	border-radius: 7px;
	color: #a4a4a4;
	background: transparent;
	transition: color 160ms ease, background-color 160ms ease, border-color 160ms ease;
}
.chat-creation-workspace :deep(.chat-session:hover) { color: #fff; background: var(--chat-surface); border-color: var(--chat-border); }
.chat-creation-workspace :deep(.chat-session.is-active) { color: #fff !important; background: var(--chat-surface) !important; border-color: var(--chat-border-strong) !important; box-shadow: inset 2px 0 0 var(--chat-accent); }
.chat-creation-workspace :deep(.chat-session__content) { flex: 1; }
.chat-creation-workspace :deep(.chat-session__icon) { flex: 0 0 auto; color: #777; font-size: 18px; }
.chat-creation-workspace :deep(.chat-session.is-active .chat-session__icon) { color: var(--chat-accent); }
.chat-creation-workspace :deep(.chat-session__title) { max-width: 178px; font-size: 12px; font-weight: 550; }
.chat-creation-workspace :deep(.chat-session__actions) { position: relative; right: -34px; align-items: center; color: #8a8a8a; opacity: 0; transition: right 160ms ease, opacity 160ms ease; }
.chat-creation-workspace :deep(.chat-session:hover .chat-session__actions),
.chat-creation-workspace :deep(.chat-session.is-active .chat-session__actions) { right: 0; opacity: 1; }
.chat-creation-workspace :deep(.chat-conversation) { color: var(--chat-text); background: var(--chat-bg); }
.chat-creation-workspace :deep(.chat-header) { border-bottom: 1px solid var(--chat-border); background: rgba(20,20,20,.92); backdrop-filter: blur(16px); }
.chat-creation-workspace :deep(.chat-header__inner) { height: 62px; }
.chat-creation-workspace :deep(.chat-header__title h1) { width: min(460px, 38vw); color: #fff; font-size: 15px; font-weight: 600; letter-spacing: -.01em; }
.chat-creation-workspace :deep(.chat-header__actions) { gap: 8px; padding-right: 16px; color: #8f8f8f; }
.chat-creation-workspace :deep(.chat-header__action) { display: grid; width: 34px; height: 34px; place-items: center; border: 1px solid transparent; border-radius: 6px; transition: color 160ms ease, background-color 160ms ease, border-color 160ms ease; }
.chat-creation-workspace :deep(.chat-header__action:hover) { color: #fff; border-color: var(--chat-border); background: var(--chat-surface); }
.chat-creation-workspace :deep(.chat-conversation__main) { background: radial-gradient(circle at 50% 0, rgba(255,255,255,.025), transparent 34%), var(--chat-bg); }
.chat-creation-workspace :deep(.chat-thread) { max-width: 980px; padding: 24px 38px 120px !important; }
.chat-creation-workspace :deep(.chat-message) { margin-bottom: 20px; }
.chat-creation-workspace :deep(.chat-message__meta) { margin-bottom: 6px; color: #686868; }
.chat-creation-workspace :deep(.chat-message__meta > span) { color: #686868 !important; font-size: 10px; }
.chat-creation-workspace :deep(.chat-message__body) { display: flex; }
.chat-creation-workspace :deep(.chat-message--user .chat-message__body) { justify-content: flex-end; }
.chat-creation-workspace :deep(.chat-message-card.message-request) { width: min(920px, 96%); max-width: min(920px, 96%); color: #f3f3f3 !important; }
.chat-creation-workspace :deep(.user-message-bubble .chat-message-card.message-request) { box-sizing: border-box; padding: 10px 13px; border-radius: 9px 9px 3px 9px; border: 1px solid var(--chat-border); background: var(--chat-surface); }
.chat-creation-workspace :deep(.user-message-content) {
	max-width: 100%;
	min-width: 0;
	white-space: normal;
	overflow-wrap: break-word;
	word-break: break-word;
}
.chat-creation-workspace :deep(.user-message-card .user-message-content > div) { width: 100%; }
.chat-creation-workspace :deep(.chat-message-card.message-reply) { max-width: 100%; color: #e3e3e3 !important; }
.chat-creation-workspace :deep(.chat-message-card .markdown-body) { color: #dcdcdc; font-size: 14px; line-height: 1.75; }
.chat-creation-workspace :deep(.chat-message-card .markdown-body p) { margin: 0 0 10px; }
.chat-creation-workspace :deep(.chat-message-card .markdown-body p:last-child) { margin-bottom: 0; }
.chat-creation-workspace :deep(.chat-message-card .markdown-body pre) { overflow: hidden; border: 1px solid var(--chat-border); border-radius: 7px; background: #101010; }
.chat-creation-workspace :deep(.chat-message-actions) { margin-top: 7px; padding: 0; color: #777; }
.chat-creation-workspace :deep(.chat-message-actions > div) { min-height: 28px; padding: 0 7px; border-radius: 5px; }
.chat-creation-workspace :deep(.chat-message-actions > div:hover) { color: #fff; background: var(--chat-surface); }

.chat-creation-workspace :deep(.chat-composer) { position: relative; z-index: 25; background: linear-gradient(180deg, rgba(20,20,20,0), var(--chat-bg) 30%); }
.chat-creation-workspace :deep(.chat-composer__inner) { max-width: 980px; margin: 0 auto; padding: 18px 38px 22px; }
.chat-creation-workspace :deep(.chat-composer__box) { overflow: hidden; border: 1px solid var(--chat-border-strong); border-radius: 9px; background: #1b1b1b; box-shadow: 0 14px 38px rgba(0,0,0,.22); transition: border-color 160ms ease, box-shadow 160ms ease; }
.chat-creation-workspace :deep(.chat-composer__box:hover) { border-color: rgba(255,255,255,.22); }
.chat-creation-workspace :deep(.chat-composer__box:focus-within) { border-color: var(--chat-accent); box-shadow: 0 0 0 2px rgba(237,207,131,.1), 0 14px 38px rgba(0,0,0,.26); }
.chat-creation-workspace :deep(.chat-composer__box .n-input) { min-height: 70px; background: transparent !important; }
.chat-creation-workspace :deep(.chat-composer__box textarea) { color: #f5f5f5; font-size: 14px; line-height: 1.6; }
.chat-creation-workspace :deep(.chat-composer__box textarea::placeholder) { color: #676767; }
.chat-creation-workspace :deep(.chat-composer__toolbar) { border-top: 1px solid rgba(255,255,255,.05); }
.chat-creation-workspace :deep(.chat-composer__toolbar .n-button--quaternary-type) { color: #8f8f8f; }
.chat-creation-workspace :deep(.chat-composer__toolbar .n-button--quaternary-type:hover) { color: #fff; background: var(--chat-surface); }
.chat-creation-workspace :deep(.chat-composer__send) { width: 38px; height: 38px; border-radius: 7px !important; box-shadow: none !important; }

@media (max-width: 767px) {
	.chat-creation-workspace :deep(.chat-thread) { padding: 16px 14px 100px !important; }
	.chat-creation-workspace :deep(.chat-composer__inner) { padding: 12px 14px 14px; }
	.chat-creation-workspace :deep(.chat-header__title h1) { width: 48vw; }
	.chat-creation-workspace :deep(.chat-message-card.message-request) { width: 98%; max-width: 98%; }
}
</style>
