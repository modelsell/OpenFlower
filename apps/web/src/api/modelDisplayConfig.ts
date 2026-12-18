import { get } from '@/utils/request'

export type ModelDisplayScene = 'chat' | 'image' | 'video'

export interface ModelDisplayConfig {
  id: number
  scene: ModelDisplayScene
  model: string
  displayName: string
  icon?: string
  description?: string
  sort: number
  visible: number | boolean
  enabled: number | boolean
  disabledReason?: string
  capabilities?: Record<string, any>
}

export function fetchModelDisplayConfig(scene: ModelDisplayScene) {
  return get<ModelDisplayConfig[]>({
    url: '/modelDisplayConfig/list',
    data: { scene },
  })
}

// Keep existing audio imports compatible with the dedicated audio API module.
export {
  fetchAudioModels,
  fetchAudioGenerations,
  deleteAudioGeneration,
  createAudioGeneration,
  createAudioTranscription,
} from './audio'
export type { AudioMode, AudioModelConfig, AudioGeneration } from './audio'
