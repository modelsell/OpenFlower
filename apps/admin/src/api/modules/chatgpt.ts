import api from '../index'

interface ChatCategory {
  id?: number
  name: string
  status: boolean
  icon: string
  order: number
}

interface ChatEntry {
  id?: number
  typeId: number
  status: boolean
  title: string
  order: number
  prompt: string
  appId?: number
  url?: string
}

export default {
  queryKeyList: (params: Api.ListQuery) => api.get('chatgpt/keyList', { params }),
  queryKeyModelList: (params: Api.ListQuery) => api.get('chatgpt/keyModelList', { params }),
  queryKeyDetail: (params: { id: number }) => api.get('chatgpt/keyDetail', { params }),
  addGptKey: (data: any) => api.post('chatgpt/addKey', data),
  updateGptKey: (data: any) => api.post('chatgpt/updateKey', data),
  addWhiteUser: (data: any) => api.post('chatgpt/addWhiteUser', data),
  updateWhiteUser: (data: any) => api.post('chatgpt/updateWhiteUser', data),
  queryWhiteUserList: (params: Api.ListQuery) => api.get('chatgpt/userWhiteList', { params }),
  deleteGptKey: (data: any) => api.post('chatgpt/deleteKey', data),
  queryChatBoxTypes: () => api.get('chatgpt/queryChatBoxTypes'),
  setChatBoxType: (data: ChatCategory) => api.post('chatgpt/setChatBoxType', data),
  delChatBoxType: (data: { id: number }) => api.post('chatgpt/delChatBoxType', data),
  queryChatBoxs: () => api.get('chatgpt/queryChatBoxs'),
  setChatBox: (data: ChatEntry) => api.post('chatgpt/setChatBox', data),
  delChatBox: (data: { id: number }) => api.post('chatgpt/delChatBox', data),

  queryChatPreTypes: () => api.get('chatgpt/queryChatPreTypes'),
  setChatPreType: (data: ChatCategory) => api.post('chatgpt/setChatPreType', data),
  delChatPreType: (data: { id: number }) => api.post('chatgpt/delChatPreType', data),
  queryChatPres: () => api.get('chatgpt/queryChatPres'),
  setChatPre: (data: ChatEntry) => api.post('chatgpt/setChatPre', data),
  delChatPre: (data: { id: number }) => api.post('chatgpt/delChatPre', data),
}
