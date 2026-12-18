import { post } from '@/utils/request'

export interface CanvasTemplateItem {
  id: number
  title: string
  description: string
  coverUrl: string
  category: string
  tags: string[]
}

export interface CanvasTemplateDetail extends CanvasTemplateItem {
  content: string
  snapshotUrl: string
}

export interface SubmitCanvasTemplatePayload {
  sourceCanvasId: string
  title: string
  description?: string
  coverUrl?: string
  category?: string
  tags?: string[]
}

export function fetchCanvasTemplateList<T = { list: CanvasTemplateItem[] }>() {
  return post<T>({ url: '/canvas-template/list' })
}

export function fetchCanvasTemplateDetail<T = CanvasTemplateDetail>(data: { templateId: number }) {
  return post<T>({ url: '/canvas-template/detail', data })
}

export function useCanvasTemplate<T = { canvasId: string }>(data: { templateId: number; projectId?: number; teamId?: number; title?: string }) {
  return post<T>({ url: '/canvas-template/use', data })
}

export function submitCanvasTemplate<T = { id: number }>(data: SubmitCanvasTemplatePayload) {
  return post<T>({ url: '/canvas-template/submit', data })
}
