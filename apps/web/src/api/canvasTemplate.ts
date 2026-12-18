import { get, post } from '@/utils/request'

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

export function fetchCanvasTemplateList<T = { list: CanvasTemplateItem[] }>(): Promise<T> {
  return post<T>({ url: '/canvas-template/list' })
}

export function fetchCanvasTemplateDetail<T = CanvasTemplateDetail>(data: { templateId: number }): Promise<T> {
  return post<T>({ url: '/canvas-template/detail', data })
}

export function useCanvasTemplate<T = { canvasId: string }>(data: { templateId: number; projectId?: number; teamId?: number; title?: string }): Promise<T> {
  return post<T>({ url: '/canvas-template/use', data })
}

export function submitCanvasTemplate<T = { id: number }>(data: SubmitCanvasTemplatePayload): Promise<T> {
  return post<T>({ url: '/canvas-template/submit', data })
}
