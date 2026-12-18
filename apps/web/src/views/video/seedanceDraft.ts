export interface SeedanceDraftTask {
  draft: boolean
  status: string
  taskId: string
  createdAt: string | number
  model: string
  catalogModel?: string
  outputFormat?: string
  returnLastFrame?: boolean
  watermark?: boolean
}

export interface SeedanceDraftFinalOptions {
  model: string
  catalogModel?: string
  draftTaskId: string
  outputFormat?: string
  returnLastFrame?: boolean
  watermark?: boolean
}

export const SEEDANCE_DRAFT_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000

export function isSeedance25Model(model: unknown): boolean {
  const value = String(model || '')
  return /seedance-2(?:-|\.)5(?:\b|[-_])/i.test(value)
    || /^(?:doubao)?seedance2\.?5(?:$|[^0-9])/.test(value.toLowerCase().replace(/[ _-]+/g, ''))
}

export function readSeedanceDraftTask(row: Record<string, any>): SeedanceDraftTask {
  const info = row.video_info && typeof row.video_info === 'object' ? row.video_info : {}
  return {
    draft: (info.draft ?? row.draft) === true,
    status: String(row.status || row.state || ''),
    taskId: String(row.luma_video_id || row.server_id || row.taskId || ''),
    createdAt: info.created_at || row.draftCreatedAt || row.createdAt || '',
    model: String(row.model || ''),
    catalogModel: row.catalogModel || info.catalogModel || undefined,
    outputFormat: info.output_format ?? row.outputFormat,
    returnLastFrame: info.return_last_frame ?? row.returnLastFrame,
    watermark: info.watermark ?? row.watermark,
  }
}

export function getSeedanceDraftEligibility(task: SeedanceDraftTask, now = Date.now()): { allowed: boolean; reason: string } {
  if (!task.draft || !isSeedance25Model(task.model)) return { allowed: false, reason: '仅 Seedance 2.5 草稿支持生成正式视频' }
  if (!['completed', 'succeeded'].includes(task.status)) return { allowed: false, reason: '草稿成功后才能生成正式视频' }
  if (!task.taskId.startsWith('task_')) return { allowed: false, reason: '草稿任务信息不完整，请重新生成草稿' }
  const numericTime = typeof task.createdAt === 'number' || /^\d+(?:\.\d+)?$/.test(task.createdAt) ? Number(task.createdAt) : NaN
  const createdAt = Number.isFinite(numericTime) ? numericTime * (numericTime < 1e12 ? 1000 : 1) : Date.parse(String(task.createdAt))
  if (!Number.isFinite(createdAt) || createdAt <= 0) return { allowed: false, reason: '无法确认草稿有效期，请重新生成草稿' }
  if (now >= createdAt + SEEDANCE_DRAFT_LIFETIME_MS) return { allowed: false, reason: '草稿已超过 7 天有效期，请重新生成草稿' }
  return { allowed: true, reason: '' }
}

export function buildSeedanceDraftFinalPayload(options: SeedanceDraftFinalOptions): lumaVideo.lumaDraftFinalBody {
  if (!isSeedance25Model(options.model) || !options.draftTaskId.startsWith('task_')) throw new Error('草稿任务信息无效')
  const payload: lumaVideo.lumaDraftFinalBody = {
    mode: 'seedanceModel',
    model: options.model,
    ...(options.catalogModel ? { catalogModel: options.catalogModel } : {}),
    draft: false,
    draft_task_id: options.draftTaskId,
    resolution: '1080p',
  }
  if (['mp4', 'mov'].includes(options.outputFormat || '')) payload.output_format = options.outputFormat as 'mp4' | 'mov'
  if (typeof options.returnLastFrame === 'boolean') payload.return_last_frame = options.returnLastFrame
  if (typeof options.watermark === 'boolean') payload.watermark = options.watermark
  return payload
}
