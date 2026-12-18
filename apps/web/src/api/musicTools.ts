import post, { get } from '@/utils/request'
import type { AudioGeneration } from './audio'

export interface MusicTool {
  operation: string
  label: string
  model?: string
  enabled?: boolean
  available?: boolean
  disabledReason?: string
  route?: string
}

export function fetchMusicToolCatalog() {
  return get<MusicTool[]>({ url: '/audio/music-tools/catalog' })
}
export function submitMusicTool(data: { operation: 'lyrics'; prompt: string } | { operation: 'stem'; clipId: string; stemType: 'vocals' | 'instrumental' }) {
  return post<AudioGeneration>({ url: '/audio/music-tools/submit', data, timeout: 180000 })
}
export function fetchMusicToolTask(id: number) {
  return get<AudioGeneration>({ url: `/audio/music-tools/tasks/${id}` })
}
export function fetchMusicToolHistory(data = { page: 1, size: 50 }) {
  return get<{ rows: AudioGeneration[]; count: number }>({ url: '/audio/generations', data: { ...data, mode: 'music' } })
}
