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
  return get<T>({ url: '/mj-batch/list', data })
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


// 打包下载
export const downloadBatchImages = (batchId: number) => {
  return get({ url: `/mj-batch/${batchId}/download`})
}

// 添加以下接口定义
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

// 添加获取列表和下载的接口
export function getBatchTaskList(params?: { page?: number; pageSize?: number }) {
  return get<{ list: MjBatchTaskItem[]; total: number }>({
    url: '/mj-batch/list',
    data: params
  })
}

export interface HttpOption {
  url: string
  data?: any
  headers?: Record<string, string>
}

// 修改 HttpOption 类型以支持 responseType
interface HttpOptionWithResponseType extends HttpOption {
  responseType?: 'blob'
}

// 修改下载方法
export function downloadBatchTask(batchId: string) {
  return get<Blob>({
    url: `/mj-batch/${batchId}/download`,
    responseType: 'blob'
  } as HttpOptionWithResponseType)
}

// 修改详情接口返回类型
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

// 修改获取详情的方法
export function getBatchTaskDetail(taskId: number) {
  return get<{
    code: number
    data: BatchTaskDetailResponse
    success: boolean
    message: string
  }>({
    url: '/mj-batch/detail',
    data: { taskId }
  })
}

// 添加处理图片接口
export function processTaskImages(taskId: number) {
  return post<any>({
    url: `/mj-batch/process-images/${taskId}`
  })
}