import { getSeedanceDraftEligibility } from '@/views/video/seedanceDraft'

export type CanvasSeedanceDraftTask = {
  draft: boolean
  status: string
  taskId: string
  createdAt: string | number
  model: string
  catalogModel: string
  nodeId: string
  runId: string
  userId?: string
  outputFormat?: string
  returnLastFrame?: boolean
  watermark?: boolean
}

/** The result identity stays separate from editable generation settings. */
export function buildCanvasSeedanceDraftTask(nodeId: string, runId: string, raw: any, previous?: CanvasSeedanceDraftTask | null, userId?: string, catalogModel?: string): CanvasSeedanceDraftTask | null {
  const taskId = String(raw?.taskId || raw?.luma_video_id || raw?.server_id || '')
  if (previous && (previous.nodeId !== nodeId || previous.runId !== runId || (taskId && previous.taskId && taskId !== previous.taskId))) previous = null
  const info = raw?.video_info || {}
  const draft = typeof raw?.draft === 'boolean' ? raw.draft : typeof info.draft === 'boolean' ? info.draft : previous?.draft
  if (draft !== true) return null
  return {
    draft: true,
    status: String(raw?.status || raw?.state || previous?.status || 'pending'),
    taskId: taskId || previous?.taskId || '',
    createdAt: raw?.draftCreatedAt ?? info.created_at ?? raw?.createdAt ?? previous?.createdAt ?? '',
    model: String(raw?.model || previous?.model || ''),
    catalogModel: String(catalogModel || previous?.catalogModel || raw?.catalogModel || info.catalogModel || raw?.model || ''),
    nodeId,
    runId,
    userId: raw?.userId != null ? String(raw.userId) : previous?.userId || userId,
    outputFormat: raw?.output_format ?? info.output_format ?? previous?.outputFormat,
    returnLastFrame: raw?.return_last_frame ?? info.return_last_frame ?? previous?.returnLastFrame,
    watermark: raw?.watermark ?? info.watermark ?? previous?.watermark,
  }
}

export function getCanvasSeedanceDraftEligibility(nodeId: string, data: any, now = Date.now(), userId?: string) {
  const task = data?.seedanceDraftTask as CanvasSeedanceDraftTask | undefined
  if (!task || task.nodeId !== nodeId || task.runId !== String(data?.videoGenRunId || '') || data?.isLoading || data?.error || !data?.content) {
    return { allowed: false, reason: '当前节点没有可用的草稿结果' }
  }
  if (task.userId && task.userId !== userId) return { allowed: false, reason: '请使用创建草稿的账号生成正式视频' }
  return getSeedanceDraftEligibility(task, now)
}

export function getCanvasSeedanceFinalEligibility(nodeId: string, data: any, now = Date.now(), userId?: string) {
  const source = data?.seedanceFinalSource
  if (!source?.task || source.nodeId !== nodeId || data?.isLoading) return { allowed: false, reason: '当前节点没有可重试的正式视频任务' }
  if (source.task?.userId && source.task.userId !== userId) return { allowed: false, reason: '请使用创建草稿的账号生成正式视频' }
  return getSeedanceDraftEligibility(source.task, now)
}

export function buildCanvasSeedanceFinalSource(nodeId: string, raw: any, previous?: any) {
  const info = raw?.video_info || {}
  const taskId = String(raw?.draft_task_id || info.draft_task_id || '')
  if (!taskId) return previous?.nodeId === nodeId ? previous : null
  if (previous?.nodeId === nodeId && previous?.task?.taskId === taskId) return previous
  return {
    nodeId,
    task: { draft: true, status: 'completed', taskId, createdAt: raw?.draftSourceCreatedAt ?? info.draft_source_created_at ?? '',
      model: String(raw?.model || ''), catalogModel: String(raw?.catalogModel || info.catalogModel || raw?.model || ''), userId: raw?.userId != null ? String(raw.userId) : undefined },
    body: { output_format: raw?.output_format ?? info.output_format, return_last_frame: raw?.return_last_frame ?? info.return_last_frame, watermark: raw?.watermark ?? info.watermark },
  }
}
