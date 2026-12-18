import { computed } from 'vue'
import { useChatStore } from '@/store'

// Image tools and the local gallery share the same per-conversation history.
export function useImageChat(activeId: () => number) {
  const store = useChatStore()
  const history = (uuid: number) => store.$state.chat?.find(group => group.uuid === uuid)?.data
  const dataSources = computed(() => history(activeId()) ?? [])

  function addChat(uuid: number, chat: Chat.Chat) {
    const messages = history(uuid)
    if (messages) messages.push(chat)
    else (store.$state.chat ??= []).push({ uuid, data: [chat] })
  }

  function getChatByUuidAndIndex(uuid: number, index: number) {
    return history(uuid)?.[index]
  }

  function updateChatSome(uuid: number, index: number, fields: Partial<Chat.Chat>) {
    const message = getChatByUuidAndIndex(uuid, index)
    if (message) Object.assign(message, fields)
  }

  return { dataSources, addChat, getChatByUuidAndIndex, updateChatSome }
}
