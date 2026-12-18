import { get, post, del } from '@/utils/request'

export function createCommentThread(data: { canvasId: string; x: number; y: number; nodeId?: string }) {
  return post({ url: '/canvas/comments/thread', data })
}

export function listCommentThreads(data: { canvasId: string }) {
  return get({ url: '/canvas/comments/threads', data })
}

export function updateCommentThread(threadId: number | string, data: { resolved?: boolean; x?: number; y?: number }) {
  return post({ url: `/canvas/comments/thread/${threadId}`, data })
}

export function deleteCommentThread(threadId: number | string) {
  return del({ url: `/canvas/comments/thread/${threadId}` })
}

export function listCommentsByCanvas(data: { canvasId: string; page?: number; size?: number }) {
  return get({ url: '/canvas/comments', data })
}

export function listCommentsByThread(threadId: number | string, data?: { page?: number; size?: number; share?: string }) {
  return get({ url: `/canvas/comments/thread/${threadId}`, data })
}

export function createCommentItem(data: { threadId: number | string; content: string; mentions?: Array<{ userId: number; username?: string; avatar?: string }>; replyToCommentId?: number | string }) {
  return post({ url: '/canvas/comments', data })
}

export function updateCommentItem(commentId: number | string, data: { content?: string; mentions?: Array<{ userId: number; username?: string; avatar?: string }> }) {
  return post({ url: `/canvas/comments/${commentId}`, data })
}

export function deleteCommentItem(commentId: number | string) {
  return del({ url: `/canvas/comments/${commentId}` })
}