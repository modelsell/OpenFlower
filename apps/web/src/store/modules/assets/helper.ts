export type AssetType = 'image' | 'video' | 'text' | 'audio'
export type AssetCategory = 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop'

export type AssetNodeType = 'text' | 'image' | 'video' | 'music' | 'audio'

export interface AssetSource {
  nodeId?: string
  projectId?: string
  nodeType?: AssetNodeType | null
  subjectId?: string
  subjectName?: string
  subjectDesc?: string
  voiceId?: string
  voice_id?: string
  images?: string[]
}

export interface AssetItem {
  id: string
  type: AssetType
  category?: AssetCategory | null
  title?: string
  url: string
  coverUrl?: string
  ownerId?: string | number
  teamId?: number | null
  isPublic?: number
  tags?: string[]
  nodeType?: AssetNodeType | null
  createdAt?: string
  lastUsedAt?: string
  usageCount?: number
  source?: AssetSource
}

export interface AssetState {
  recentAssets: AssetItem[]
  myAssets: AssetItem[]
  teamAssets: AssetItem[]
  publicAssets: AssetItem[]
  searchQuery: string
  typeFilter: AssetType | null
  categoryFilter: AssetCategory | null
  loading: boolean
}

export function getLocalKey(userId: string | number | undefined, name: string) {
  const uid = userId ? String(userId) : 'anonymous'
  return `asset:${uid}:${name}`
}
