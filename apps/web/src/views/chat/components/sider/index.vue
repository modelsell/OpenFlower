<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAppStore, useChatStore } from '@/store'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import { SvgIcon } from '@/components/common'
import List from './List.vue'

defineProps<{
  isShowAide?: boolean
}>()

const appStore = useAppStore()
const chatStore = useChatStore()
const { isMobile, isSmallXl } = useBasicLayout()

const groupKeyWord = ref('')
const addLoading = ref(false)

const mobileSafeArea = computed(() => (
  isMobile.value
    ? { paddingBottom: 'env(safe-area-inset-bottom)' }
    : {}
))

watch(
  isMobile,
  value => appStore.setSiderCollapsed(value),
  { immediate: true, flush: 'post' },
)

function handleInputGroupSearch(value: string) {
  groupKeyWord.value = value
  chatStore.setGroupKeyWord(value)
}

async function handleAdd() {
  try {
    addLoading.value = true
    await chatStore.addNewChatGroup()
    await chatStore.queryMyGroup()
    if (isMobile.value)
      appStore.setSiderCollapsed(true)
  }
  finally {
    addLoading.value = false
  }
}
</script>

<template>
  <div class="chat-sidebar flex h-full flex-col" :style="mobileSafeArea">
    <main class="chat-sidebar__main flex h-full min-h-0 flex-1 flex-col">
      <div class="flex min-h-0 flex-1 flex-col px-3 py-4">
        <div v-if="isSmallXl" class="h-[50px]" />

        <div class="chat-sidebar__heading flex items-center justify-between gap-4">
          <div>
            <span class="chat-sidebar__eyebrow">WORKSPACE</span>
            <h2>智能对话</h2>
          </div>
          <n-button
            class="chat-sidebar__new"
            type="primary"
            aria-label="新建对话"
            :loading="addLoading"
            @click="handleAdd"
          >
            <SvgIcon icon="tabler:plus" />
          </n-button>
        </div>

        <div class="chat-sidebar__search my-3 flex">
          <n-input
            ref="searchRef"
            v-model:value="groupKeyWord"
            class="chat-sidebar__search-input"
            :bordered="false"
            type="text"
            placeholder="搜索对话"
            clearable
            @input="handleInputGroupSearch"
          >
            <template #prefix>
              <SvgIcon icon="mingcute:search-line" />
            </template>
          </n-input>
        </div>

        <div class="chat-sidebar__section-label">
          对话历史
        </div>
        <div class="chat-sidebar__list min-h-0 flex-1 overflow-hidden">
          <List />
        </div>
      </div>
    </main>
  </div>
</template>
