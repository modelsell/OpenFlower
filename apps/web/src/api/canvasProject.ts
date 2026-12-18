import { get, post } from '@/utils/request'

export function fetchCanvasCreate(data: { title?: string }) {
  return post({ url: '/canvas/create', data })
}

export function fetchCanvasList(data: { page: number; size: number; order?: string }) {
  return get({ url: '/canvas/list', data })
}

export function fetchCanvasSharedToMe(data: { page: number; size: number; order?: string }) {
  return get({ url: '/canvas/list-shared-to-me', data })
}

export function fetchCanvasListByTeam<T>(data: { teamId: number; page: number; size: number; order?: 'asc' | 'desc'; q?: string }): Promise<T> {
  return get<T>({ url: '/canvas/list-team', data })
}

export function fetchCanvasDetail(data: { canvasId: string }) {
  return get({ url: '/canvas/detail', data })
}

export type CanvasPendingTask = {
  type: 'image' | 'video' | 'music'
  dbId: string
  taskId?: string
  canvasId: string
  canvasNodeId: string
  status: 'pending' | 'processing' | 'success' | 'failed'
  result?: any
  error?: string
  updatedAt: string
}

export function fetchCanvasPendingTasks(data: { canvasId: string }) {
  return get<CanvasPendingTask[]>({ url: '/canvas/tasks/pending', data })
}

export function consumeCanvasPendingTask(data: {
  canvasId: string
  type: 'image' | 'video' | 'music'
  dbId?: string
  taskId?: string
  canvasNodeId: string
  resultKey: string
}) {
  return post<{ ok: boolean }>({ url: '/canvas/tasks/consume', data })
}

export function confirmCanvasQuarantine(data: { canvasId: string; quarantineId: string; confirmEmpty?: boolean }) {
  return post<{ ok: boolean; canvasId: string; quarantineId: string; nodeCount: number; edgeCount: number; liveDocReplaced?: boolean }>({
    url: '/canvas/quarantine/confirm',
    data,
  })
}

export function fetchLatestCanvasQuarantine(data: { canvasId: string }) {
  return get<{
    ok: boolean
    canvasId: string
    quarantine: null | {
      quarantineId: string
      reason: string
      details: any
      ts: number
      nodeCount: number
      edgeCount: number
    }
  }>({ url: '/canvas/quarantine/latest', data })
}

export function dismissCanvasQuarantine(data: { canvasId: string; quarantineId: string }) {
  return post<{ ok: boolean; canvasId: string; quarantineId: string }>({
    url: '/canvas/quarantine/dismiss',
    data,
  })
}

export function fetchCanvasPublicDetail(data: { canvasId: string; share: string }) {
  return get({ url: '/canvas/public/detail', data })
}

export function fetchCanvasClone(data: { sourceCanvasId: string; title?: string; share?: string }): Promise<{ canvasId: string }> {
  return post({ url: '/canvas/clone', data })
}

export function fetchCanvasUpdate(data: { canvasId: string; title?: string; snapshotUrl?: string; workUrl?: string; description?: string; tags?: string[]; category?: string }) {
  return post({ url: '/canvas/update', data })
}

export function fetchCanvasDelete(data: { canvasId: string }) {
  return post({ url: '/canvas/delete', data })
}


export function updateCanvasShare(data: { canvasId: string; shareActive: boolean; shareId?: string; shareUrl?: string }) {
  return post({ url: '/canvas/share', data })
}

export function fetchCanvasShareInfo(data: { canvasId: string }) {
  return get({ url: '/canvas/share/info', data })
}

export function fetchCanvasTeamShareMembers<T>(canvasId: string): Promise<T> {
  return get<T>({ url: '/canvas/team/share-members', data: { canvasId } })
}

export function setCanvasTeamShareMembers<T>(data: { canvasId: string; list: Array<{ userId: number; active: boolean }> }): Promise<T> {
  return post<T>({ url: '/canvas/team/share-members', data })
}

export function fetchCanvasExploreCategories<T>(): Promise<T> {
  return get<T>({ url: '/canvas/explore/categories' })
}

export function fetchCanvasExploreList<T>(data: { page: number; size: number; category?: string; tag?: string; q?: string; order?: 'asc' | 'desc' }): Promise<T> {
  return get<T>({ url: '/canvas/explore/list', data })
}

// 探索页精选（Hero/Feed）列表
export function fetchCanvasShowcaseList<T>(data: { type?: string; size?: number }): Promise<T> {
  return get<T>({ url: '/canvas/explore/showcase', data })
}

export function fetchCanvasSnapshots(canvasId: string) {
  return get({ url: '/canvas/snapshots', data: { canvasId } })
}

export function fetchCanvasSnapshotDetail(id: number) {
  return get({ url: '/canvas/snapshot/detail', data: { id } })
}

// ========== 标签相关 API ==========

export function fetchCanvasTags<T>(group?: string): Promise<T> {
  return get<T>({ url: '/canvas-tags/list', data: group ? { group } : {} })
}

export function fetchCanvasTagsHot<T>(limit?: number): Promise<T> {
  return get<T>({ url: '/canvas-tags/hot', data: limit ? { limit } : {} })
}

export function fetchCanvasTagsSearch<T>(q: string, limit?: number): Promise<T> {
  return get<T>({ url: '/canvas-tags/search', data: { q, limit } })
}

// Project APIs
export function fetchProjectCreate(data: { name: string; description?: string; theme?: string; teamId?: number }) {
  return post({ url: '/canvas/project/create', data })
}

export function fetchProjectList<T>(data: { teamId?: number }): Promise<T> {
  return get<T>({ url: '/canvas/project/list', data })
}

export function fetchProjectUpdate(data: { id: number; name?: string; description?: string; theme?: string; coverImage?: string }) {
  return post({ url: '/canvas/project/update', data })
}

export function fetchProjectDelete(data: { id: number }) {
  return post({ url: '/canvas/project/delete', data })
}

export function fetchMoveCanvas(data: { canvasId: string; canvasProjectId?: number | null }) {
  return post({ url: '/canvas/project/move', data })
}

// ========== 回收站相关 API ==========

export function fetchTrashList<T>(data: { teamId: number; page?: number; size?: number; order?: 'asc' | 'desc' }): Promise<T> {
  return get<T>({ url: '/canvas/trash/list', data })
}

export function fetchTrashRestore(data: { canvasId: string }) {
  return post({ url: '/canvas/trash/restore', data })
}

export function fetchTrashPermanentDelete(data: { canvasId: string }) {
  return post({ url: '/canvas/trash/delete', data })
}
