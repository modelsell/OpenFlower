import api from '../index'

export type AudioMode = 'tts' | 'asr' | 'voice_clone' | 'voice_design' | 'audio_chat'

export default {
  list: (mode?: AudioMode) => api.get('/audio/admin/models', { params: mode ? { mode } : undefined }),
  create: (data: any) => api.post('/audio/admin/models', data),
  update: (data: any) => api.post('/audio/admin/models/update', data),
  remove: (id: number) => api.delete('/audio/admin/models', { params: { id } }),
}
