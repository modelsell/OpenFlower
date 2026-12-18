export const DEFAULT_PROJECT_ID = 'default'

export type ReturnProjectId = string | number | null | undefined
export type RouteReturnProjectId = ReturnProjectId | Array<string | null>
export interface CanvasSwitcherItem {
  canvasId: string
  title: string
  updatedAt?: string
  snapshotUrl?: string
  canvasProjectId?: number | null
}

export interface CanvasSwitcherSource {
  canvasId?: string | number
  id?: string | number
  title?: string
  updatedAt?: string
  snapshotUrl?: string
  canvasProjectId?: string | number | null
}

export function getCanvasReturnProjectId(projectId: ReturnProjectId) {
  const numericId = Number(projectId)
  if (numericId && !Number.isNaN(numericId))
    return String(numericId)
  return DEFAULT_PROJECT_ID
}

export function findReturnProject<T extends { id: string | number; isDefault?: boolean }>(
  projects: T[],
  projectId: ReturnProjectId,
) {
  if (projectId === DEFAULT_PROJECT_ID)
    return projects.find(p => p.isDefault || p.id === DEFAULT_PROJECT_ID) || null

  const numericId = Number(projectId)
  if (!numericId || Number.isNaN(numericId))
    return null

  return projects.find(p => Number(p.id) === numericId) || null
}

export function hasReturnProjectTarget(
  storedProjectId: ReturnProjectId,
  routeProjectId: RouteReturnProjectId,
) {
  if (storedProjectId)
    return true
  if (Array.isArray(routeProjectId))
    return routeProjectId.some(Boolean)
  return !!routeProjectId
}

export function filterProjectCanvasOptions<T extends CanvasSwitcherSource>(
  canvases: T[],
  projectId: ReturnProjectId,
) {
  const numericProjectId = Number(projectId)
  if (numericProjectId && !Number.isNaN(numericProjectId))
    return canvases.filter(canvas => Number(canvas.canvasProjectId) === numericProjectId)

  return canvases.filter(canvas => !canvas.canvasProjectId)
}
