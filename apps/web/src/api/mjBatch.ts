import type { Response } from '@/utils/request'
import { get, post } from '@/utils/request'

export interface MjBatchTask {
  name: string
  basePrompt?: string
  optimizePrompt?: string
  mjType: string
  moreParams: string
  planCount: number
  remark: string
  batchPrompts?: string[]
  quality?: number
  scale?: string
  customW?: string
  customH?: string
  aiModel?: string
  version?: string
}

// 创建批量任务
export function createTask<T>(data: MjBatchTask): Promise<Response<T>> {
  return post<T>({ url: '/mj-batch/create', data })
}

// 获取任务列表
export function fetchTaskList<T>(data: { page: number; pageSize: number }): Promise<Response<T>> {
  return get<T>({ url: '/mj-batch/list', data: { page: data.page, size: data.pageSize } })
}

export interface BatchTask {
  id: number
  title: string
  status: string
  createdAt: string
  totalCount: number
  completedCount: number
}

export interface SubTask {
  id: number
  prompt: string
  status: string
  imageUrl: string
  createdAt: string
}


export interface MjBatchTaskItem {
  id: number
  name: string
  createdAt: string
  updatedAt: string
  userId: number
  basePrompt: string
  optimizePrompt: string
  planCount: number
  mjType: string
  moreParams: string
  finishedCount: number
  failedCount: number
  status: number
}

export function getBatchTaskList(params?: { page?: number; size?: number }) {
  return get<{ items: MjBatchTaskItem[]; total: number }>({
    url: '/mj-batch/list',
    data: params
  })
}

// The API returns a signed download URL in the usual response envelope.
export function downloadBatchTask(batchId: number) {
  return get<string>({ url: `/mj-batch/${batchId}/download` })
}

export const downloadBatchImages = downloadBatchTask

export interface MjBatchTaskDetail {
  id: number
  createdAt: string
  updatedAt: string
  batchTaskId: number
  fullPrompt: string
  status: number
  mjTaskId: string
  imageUrl: string
  ossUrl: string
  failReason: string | null
  progress: number
  duration: number
  processedImages: string[]
}

interface BatchTaskDetailResponse {
  id: number
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  userId: number
  name: string
  basePrompt: string
  optimizePrompt: string
  planCount: number
  mjType: string
  moreParams: string
  finishedCount: number
  failedCount: number
  status: number
  downloadUrl: string | null
  remark: string | null
  subTasks: MjBatchTaskDetail[]
}

export function getBatchTaskDetail(taskId: number) {
  return get<BatchTaskDetailResponse>({
    url: '/mj-batch/detail',
    data: { taskId }
  })
}

export function processTaskImages(taskId: number) {
  return post<any>({
    url: `/mj-batch/process-images/${taskId}`
  })
}
