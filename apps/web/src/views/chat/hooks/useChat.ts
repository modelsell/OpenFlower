import { useChatStore } from '@/store'

export function useChat() {
  const chatStore = useChatStore()

  const addGroupChat = (chat: Chat.Chat) => {
    chatStore.addGroupChat(chat)
  }

  const updateGroupChat = (index: number, chat: Chat.Chat) => {
    chatStore.updateGroupChat(index, chat)
  }

  const updateGroupChatSome = (index: number, chat: Partial<Chat.Chat>) => {
    chatStore.updateGroupChatSome(index, chat)
  }

  //创作工具操作
    const addToolListChat = (chat: Chat.Chat) => {
    chatStore.addToolListChat(chat)
  }

  const updateToolListChat = (index: number, chat: Chat.Chat) => {
    chatStore.updateToolListChat(index, chat)
  }

  const updateToolListChatSome = (index: number, chat: Partial<Chat.Chat>) => {
    chatStore.updateToolListChatSome(index, chat)
  }
  const updateToolListNullChat = () => {
    chatStore.updateToolListNullChat()
  }
  //小说
  const addNovelChat = (chat: Chat.Chat) => {
    chatStore.addNovelListChat(chat)
  }
  const updateNovelChat = (index: number, chat: Chat.Chat) => {
    chatStore.updateNovelListChat(index, chat)
  }
  const updateNovelChatSome = (index: number, chat: Partial<Chat.Chat>) => {
    chatStore.updateNovelListChatSome(index, chat)
  }
  const updateNovelNullChat = () => {
    chatStore.updateNovelListNullChat()
  }

  return {
    addGroupChat,
    updateGroupChat,
    updateGroupChatSome,
    //创作工具
    addToolListChat,
    updateToolListChat,
    updateToolListChatSome,
    updateToolListNullChat,

    //小说
    addNovelChat,
    updateNovelChat,
    updateNovelChatSome,
    updateNovelNullChat

  }
}
