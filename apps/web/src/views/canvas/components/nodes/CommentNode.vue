<script setup lang="ts">
import { ref, onMounted, watch, computed, nextTick } from 'vue'
import { NPopover, NInput, NButton, NAvatar, NTag } from 'naive-ui'
import { useCanvasCommentsStoreWithOut } from '@/stores/canvasComments'
import { getTeamMembersAPI } from '@/api/team'
import { t } from '@/locales'

const props = defineProps<{ id: string; data: any; share?: string; selected?: boolean; registerNodeEl?: (nid: string, el: Element | null) => void }>()
const emit = defineEmits<{ (e: 'resolve', payload: { nodeId: string; threadId: number | string }): void; (e: 'delete', payload: { nodeId: string }): void }>()
const show = ref(false)
const content = ref('')
const inputRef = ref<any>(null)
const store = useCanvasCommentsStoreWithOut()
const threadId = ref<string | number | null>(props?.data?.threadId || null)

const thread = computed(() => (store.threads || []).find(x => String(x.id) === String(threadId.value || '')) || null)
const comments = computed(() => store.commentsByThread[String(threadId.value || '')] || [])
const latestAvatar = computed(() => {
  const l = thread.value?.latest
  if (l && l.author && l.author.avatar) return String(l.author.avatar)
  const arr = comments.value
  const last = arr.length ? arr[arr.length - 1] : null
  if (last?.author?.avatar) return String(last.author.avatar)
  return String(props?.data?.avatar || '')
})
const count = computed(() => Number(thread.value?.commentsCount || comments.value.length || props.data?.count || 0))
const resolved = computed(() => !!(thread.value?.resolved || props.data?.resolved))

const teamMembers = ref<Array<{ userId: number; user?: { id: number; username?: string; avatar?: string } }>>([])
const showMention = ref(false)
const mentionQuery = ref('')
const mentionList = computed(() => {
  const list = (teamMembers.value || []).map(m => ({ id: m.user?.id || m.userId, username: m.user?.username || String(m.userId), avatar: m.user?.avatar || '' }))
  const q = mentionQuery.value.trim().toLowerCase()
  if (!q) return list.slice(0, 8)
  return list.filter(x => String(x.username||'').toLowerCase().includes(q)).slice(0, 8)
})
const mentions = ref<Array<{ userId: number; username?: string; avatar?: string }>>([])
const mentionActive = ref(0)

onMounted(async () => {
  try { props.registerNodeEl?.(props.id, (document.getElementById(`node-${props.id}`) as any) || null) } catch {}
  try { const rsp: any = await getTeamMembersAPI<any>(); const rows = rsp?.rows || rsp?.data?.rows || rsp?.data || []; teamMembers.value = Array.isArray(rows) ? rows : [] } catch {}
})

watch(() => props.data?.openTrigger, async (v) => { if (v) { show.value = true; await nextTick(); try { inputRef.value?.focus?.() } catch {} } })

watch(show, async (v) => { if (v && threadId.value) { try { await store.fetchThreadComments(threadId.value, props.share) } catch {} } })

async function send() {
  const tid = threadId.value
  if (!tid) return
  const text = String(content.value || '').trim()
  if (!text) return
  await store.createComment(tid, text, mentions.value)
  content.value = ''
  mentions.value = []
  showMention.value = false
}

function updateMentionQuery() {
  const val = String(content.value || '')
  const i = val.lastIndexOf('@')
  if (i >= 0) {
    const tail = val.slice(i + 1)
    const stop = tail.search(/[\s\n\r]/)
    const q = stop >= 0 ? tail.slice(0, stop) : tail
    mentionQuery.value = q
    showMention.value = q.length >= 0
    mentionActive.value = 0
  } else {
    mentionQuery.value = ''
    showMention.value = false
  }
}

function selectMention(u: { id: number; username?: string; avatar?: string }) {
  const val = String(content.value || '')
  const i = val.lastIndexOf('@')
  if (i >= 0) {
    const before = val.slice(0, i)
    const tail = val.slice(i + 1)
    const stop = tail.search(/[\s\n\r]/)
    const after = stop >= 0 ? tail.slice(stop) : ' '
    content.value = `${before}@${u.username || u.id}${after}`
    const exists = mentions.value.some(m => Number(m.userId) === Number(u.id))
    if (!exists) mentions.value.push({ userId: Number(u.id), username: u.username, avatar: u.avatar })
  }
  showMention.value = false
}

function onInputKeydown(e: KeyboardEvent) {
  if (showMention.value && mentionList.value.length) {
    const max = mentionList.value.length
    if (e.key === 'ArrowDown') { e.preventDefault(); mentionActive.value = (mentionActive.value + 1) % max }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mentionActive.value = (mentionActive.value - 1 + max) % max }
    else if (e.key === 'Enter') { e.preventDefault(); const u = mentionList.value[mentionActive.value]; if (u) selectMention(u) }
    else if (e.key === 'Escape') { showMention.value = false }
    return
  }
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
}
</script>

<template>
  <div :id="`node-${id}`" class="relative cursor-pointer">
    <div class="w-[26px] h-[26px] flex items-center justify-center shadow-sm overflow-hidden"
         :style="{ borderTopLeftRadius: '30px', borderTopRightRadius: '30px', borderBottomRightRadius: '30px', borderBottomLeftRadius: '2px' }">
      <NAvatar :round="false" :src="latestAvatar" :style="{ padding: '3px',background: '#edcf83',width: '100%', height: '100%', borderTopLeftRadius: '30px', borderTopRightRadius: '30px', borderBottomRightRadius: '30px', borderBottomLeftRadius: '2px' }" />
    </div>
    <div v-if="count>0" class="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full px-1">{{ count }}</div>
    <NPopover v-model:show="show" trigger="click" placement="bottom" :show-arrow="true">
      <template #trigger>
        <div class="absolute inset-0"></div>
      </template>
      <div class="w-[280px] relative">
        <template v-if="comments.length > 0">
          <NButton tertiary size="tiny" class="absolute top-1 right-1" :style="{ position: 'absolute', right: '8px', top: '8px', zIndex: 5 }" @click="emit('resolve', { nodeId: id, threadId: threadId as any })">{{ t('canvas.nodes.markResolved') }}</NButton>
        </template>
        <template v-else>
          <NButton tertiary size="tiny" class="absolute top-1 right-1" :style="{ position: 'absolute', right: '8px', top: '8px', zIndex: 5 }" @click="emit('delete', { nodeId: id })">{{ t('canvas.nodes.delete') }}</NButton>
        </template>
        <div class="text-xs text-gray-500 mb-2">{{ t('canvas.nodes.comment') }}</div>
        <div class="max-h-[180px] overflow-auto">
          <div v-for="c in comments" :key="c.id" class="mb-2">
            <div class="flex items-center gap-2 mb-1">
              <NAvatar :size="20" :src="c.author?.avatar||''" />
              <div class="text-xs">{{ c.author?.username || t('canvas.nodes.user') }}</div>
              <div class="text-[10px] text-gray-400">{{ new Date(c.createdAt || Date.now()).toLocaleString() }}</div>
            </div>
            <div class="text-sm whitespace-pre-wrap">{{ c.content }}</div>
            <div v-if="Array.isArray(c.mentions) && c.mentions.length" class="mt-1 flex gap-1 flex-wrap">
              <NTag v-for="m in c.mentions" :key="String(m.userId)" size="small">@{{ m.username || m.userId }}</NTag>
            </div>
          </div>
        </div>
        <div class="mt-2 relative">
          <NInput ref="inputRef" v-model:value="content" type="textarea" :placeholder="t('canvas.nodes.enterComment')" @update:value="updateMentionQuery" @keydown="onInputKeydown" />
          <NButton type="primary" size="tiny" class="absolute bottom-2 right-2" :style="{ position: 'absolute', right: '8px', bottom: '8px', zIndex: 5 }" @click="send">{{ t('canvas.nodes.send') }}</NButton>
          <div v-if="showMention && mentionList.length" class="absolute left-2 bottom-[42px] z-10 bg-white dark:bg-[#181818] border border-[#e5e7eb] dark:border-[#333] rounded-md shadow-md min-w-[180px] max-h-[160px] overflow-auto">
            <div v-for="(u,idx) in mentionList" :key="String(u.id)" class="flex items-center gap-2 px-2 py-1 cursor-pointer" :class="idx===mentionActive ? 'bg-[#edcf83]/10 dark:bg-[#edcf83]/10' : 'hover:bg-[#f5f5f5] dark:hover:bg-[#333]'" @click="selectMention(u)">
              <NAvatar :size="18" :src="u.avatar || ''" />
              <div class="text-xs">{{ u.username }}</div>
            </div>
          </div>
        </div>
      </div>
    </NPopover>
  </div>
</template>

<style scoped>
</style>