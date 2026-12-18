import request from '@/utils/request/axios'
import { post } from '@/utils/request'

export interface WorkflowListParams {
  category?: string
  page?: number
  limit?: number
}

export interface RunWorkflowParams {
  workflowId: string
  name: string
  parameters: Record<string, any>
}

export interface CozeWorkflowRunParams {
  workflow_id: string
  parameters: Record<string, any>
  botId?: string
}

export interface DifyWorkflowRunParams {
  inputs: Record<string, any>
  response_mode?: 'streaming' | 'blocking'
  user?: string
}

export interface UserWorkflow {
  id: string
  name: string
  description: string
  workflow_id: string // Coze workflow ID
  parameters: WorkflowParameter[]
  category: string
  is_public: boolean
  created_at: string
  updated_at: string
  creator_id: string
}

export interface WorkflowParameter {
  key: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'number' | 'file' | 'json'
  required: boolean
  placeholder?: string
  description?: string
  options?: Array<{ label: string; value: any }>
  min?: number
  max?: number
  step?: number
  default_value?: any
}

export interface TaskRecord {
  id: string
  name: string
  workflowId: string
  workflowName: string
  workflow_type: 'system' | 'coze' | 'dify' | 'user'
  status: 'running' | 'completed' | 'failed' | 'cancelled'
  parameters: Record<string, any>
  output?: any
  logs?: Array<{ id: string; timestamp: string; message: string }>
  createdAt: string
  updatedAt?: string
  duration?: string
  coze_execute_id?: string // Coze执行ID，用于查询结果
  error_message?: string
  debug_url?: string // Coze调试链接
}

// 获取推荐工作流列表
export function getRecommendedWorkflows(params?: WorkflowListParams) {
  return post<any>({
    url: '/workflow/recommended',
    data: params
  })
}

// 获取所有工作流列表
export function getWorkflowList(params?: WorkflowListParams) {
  return post<any>({
    url: '/workflow/list',
    data: params
  })
}

// 获取工作流详情
export function getWorkflowDetail(id: string) {
  return post<any>({
    url: '/workflow/detail',
    data: { id }
  })
}

// 运行工作流
export function runWorkflow(params: RunWorkflowParams) {
  return post<any>({
    url: '/workflow/run',
    data: params
  })
}

// ===== 用户工作流管理 =====

// 获取用户工作流列表
export function getUserWorkflows(params?: { page?: number; limit?: number; category?: string }) {
  return post<{ list: UserWorkflow[]; total: number }>({
    url: '/workflow/user/list',
    data: params
  })
}

// 创建用户工作流
export function createUserWorkflow(data: Omit<UserWorkflow, 'id' | 'created_at' | 'updated_at' | 'creator_id'>) {
  return post<UserWorkflow>({
    url: '/workflow/user/create',
    data
  })
}

// 更新用户工作流
export function updateUserWorkflow(id: string, data: Partial<UserWorkflow>) {
  return post<UserWorkflow>({
    url: '/workflow/user/update',
    data: { id, ...data }
  })
}

// 删除用户工作流
export function deleteUserWorkflow(id: string) {
  return post<any>({
    url: '/workflow/user/delete',
    data: { id }
  })
}

// 复制工作流
export function cloneWorkflow(id: string, name: string) {
  return post<UserWorkflow>({
    url: '/workflow/user/clone',
    data: { id, name }
  })
}

// ===== Coze工作流集成 =====

// 运行Coze工作流
export function runCozeWorkflow(params: CozeWorkflowRunParams) {
  return post<{
    code: number
    msg: string
    execute_id: string
    debug_url: string
    data?: {
      execute_id: string
      status: string
      debug_url?: string
    }
  }>({
    url: '/workflow/coze/run',
    data: params
  })
}

// 查询Coze工作流执行结果
export function getCozeWorkflowResult(executeId: string, workflowId?: string) {
  return post<{
    code: number
    msg: string
    data: {
      execute_id: string
      status: 'running' | 'completed' | 'failed' | 'cancelled'
      output?: string
      error_message?: string
      error_code?: string
      created_at?: number
      completed_at?: number
      debug_url?: string
      cost?: string
      token?: string
      connector_uid?: string
      bot_id?: string
    }
  }>({
    url: '/workflow/coze/result',
    data: { execute_id: executeId, workflow_id: workflowId }
  })
}

// 获取Coze工作流列表
export function getCozeWorkflows(params?: { page?: number; limit?: number }) {
  return post<any>({
    url: '/workflow/coze/list',
    data: params
  })
}

// 导入Coze工作流
export function importCozeWorkflow(data: {
  workflow_id: string
  name: string
  description: string
  parameters: WorkflowParameter[]
}) {
  return post<UserWorkflow>({
    url: '/workflow/coze/import',
    data
  })
}

// ===== Dify工作流集成 =====

// 运行Dify工作流
export function runDifyWorkflow(params: DifyWorkflowRunParams & { workflow_id: string }) {
  return post<{
    code: number
    msg: string
    data?: {
      taskId: string
      workflowRunId: string
      outputs?: Record<string, any>
    }
  }>({
    url: '/workflow/dify/run',
    data: params
  })
}

// 直接运行Dify工作流（不通过数据库记录）
export function runDifyWorkflowDirect(params: DifyWorkflowRunParams) {
  return post<{
    code: number
    msg: string
    data?: {
      workflow_run_id: string
      task_id: string
      data?: {
        id: string
        workflow_id: string
        status: 'running' | 'succeeded' | 'failed' | 'stopped'
        outputs?: Record<string, any>
        error?: string
        elapsed_time?: number
        total_tokens?: number
        total_steps?: number
        created_at: number
        finished_at: number
      }
    }
  }>({
    url: '/workflow/dify/run-direct',
    data: params
  })
}

// 导入Dify工作流
export function importDifyWorkflow(data: {
  workflow_id: string
  name: string
  description: string
  parameters: WorkflowParameter[]
}) {
  return post<UserWorkflow>({
    url: '/workflow/dify/import',
    data
  })
}

// ===== 任务管理 =====

// 获取任务记录列表
export function getTaskRecords(params?: { page?: number; limit?: number; status?: string; workflow_type?: string }) {
  return post<{
    list: TaskRecord[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>({
    url: '/workflow/tasks',
    data: params
  })
}

// 获取任务详情
export function getTaskDetail(id: string) {
  return post<TaskRecord>({
    url: '/workflow/task/detail',
    data: { id }
  })
}

// 取消任务
export function cancelTask(id: string) {
  return post<any>({
    url: '/workflow/task/cancel',
    data: { id }
  })
}

// 删除任务记录
export function deleteTaskRecord(id: string) {
  return post<any>({
    url: '/workflow/task/delete',
    data: { id }
  })
}

// 获取任务日志
export function getTaskLogs(id: string) {
  return post<any>({
    url: '/workflow/task/logs',
    data: { id }
  })
}

// 下载任务输出文件
export function downloadTaskFile(taskId: string, fileId: string) {
  return request.post<Blob>('/workflow/task/download', { taskId, fileId }, {
    responseType: 'blob'
  }).then(response => response.data)
}

// 批量删除任务记录
export function batchDeleteTasks(ids: string[]) {
  return post<any>({
    url: '/workflow/task/batch-delete',
    data: { ids }
  })
}

// 重新运行任务
export function rerunTask(id: string) {
  return post<TaskRecord>({
    url: '/workflow/task/rerun',
    data: { id }
  })
}