import { get, post, del } from '@/utils/request'
import type { Response } from '@/utils/request'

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

export function listRecentAssets(params?: { limit?: number }): Promise<Response<AssetItem[]>> {
  return get({ url: '/canvas/assets/recent', data: params })
}

export function listMyAssets(params?: { type?: AssetType; category?: AssetCategory; q?: string }): Promise<Response<AssetItem[]>> {
  return get({ url: '/canvas/assets/my', data: params })
}

export function listPublicAssets(params?: { type?: AssetType; category?: AssetCategory; q?: string }): Promise<Response<AssetItem[]>> {
  return get({ url: '/canvas/assets/public', data: params })
}

export function listTeamAssets(params?: { teamId: number; type?: AssetType; category?: AssetCategory; q?: string }): Promise<Response<AssetItem[]>> {
  return get({ url: '/canvas/assets/team', data: params })
}

export function addAsset(data: { type: AssetType; category?: AssetCategory; url: string; title?: string; coverUrl?: string; tags?: string[]; nodeType?: AssetNodeType | null; isPublic?: number; source?: AssetSource; teamId?: number; canvasId?: string }): Promise<Response<AssetItem>> {
  return post({ url: '/canvas/assets', data })
}

export function markAssetUsed(id: string): Promise<Response> {
  return post({ url: `/canvas/assets/${id}/use`, data: {} })
}

export function deleteAsset(id: string): Promise<Response> {
  return del({ url: `/canvas/assets/${id}` })
}

export function updateAsset(id: string, data: Partial<AssetItem>): Promise<Response<AssetItem>> {
  return post({ url: `/canvas/assets/${id}`, data })
}
