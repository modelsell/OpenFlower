import { HttpException, HttpStatus } from '@nestjs/common';
import { isSeedance25Model } from './seedanceModel';

export function seedanceVideoInfo(value: unknown): Record<string, any> {
  if (typeof value === 'string') {
    try { return JSON.parse(value) || {}; } catch { return {}; }
  }
  return value && typeof value === 'object' ? value as Record<string, any> : {};
}

export function seedanceCreatedAt(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  const numeric = typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(String(value)) ? Number(value) : null;
  const date = new Date(numeric == null ? String(value) : numeric < 1e12 ? numeric * 1000 : numeric);
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}

/** Local creation metadata remains authoritative when the gateway returns inherited upstream IDs. */
export function mergeSeedanceVideoInfo(stored: unknown, incoming: unknown): Record<string, any> {
  const previous = seedanceVideoInfo(stored);
  const next = seedanceVideoInfo(incoming);
  const merged = { ...previous, ...next };
  for (const key of ['id', 'draft', 'draft_task_id', 'draft_source_created_at', 'catalogModel', 'seedance_account_context'] as const) {
    if (previous[key] != null) merged[key] = previous[key];
  }
  // An earlier upstream timestamp replaces a local creation fallback conservatively.
  const createdAt = [seedanceCreatedAt(previous.created_at), seedanceCreatedAt(next.created_at)].filter(Boolean).sort()[0];
  if (createdAt) merged.created_at = createdAt;
  return merged;
}

export function seedanceTaskMetadata(task: Record<string, any>) {
  if (task.mode !== 'seedanceModel' || !isSeedance25Model(task.model)) return {};
  const info = seedanceVideoInfo(task.video_info);
  return {
    taskId: task.luma_video_id || task.server_id,
    userId: task.userId,
    model: task.model,
    catalogModel: info.catalogModel || task.model,
    draft: info.draft === true,
    draft_task_id: info.draft_task_id,
    draftCreatedAt: seedanceCreatedAt(info.created_at) || seedanceCreatedAt(task.createdAt),
    draftSourceCreatedAt: seedanceCreatedAt(info.draft_source_created_at),
    resolution: info.resolution,
    output_format: info.output_format,
    return_last_frame: info.return_last_frame,
    watermark: info.watermark,
  };
}

export function assertSeedanceDraftSource(task: Record<string, any> | null, input: { userId: number; ownerUserId: number | null; model: string; baseUrl: string }, now = Date.now()) {
  const fail = (message: string): never => { throw new HttpException(`Seedance 2.5：${message}`, HttpStatus.BAD_REQUEST); };
  if (!task || Number(task.userId) !== Number(input.userId) || Number(task.isDelete || 0) !== 0) fail('草稿任务不存在或无权使用');
  const info = seedanceVideoInfo(task.video_info);
  if (task.mode !== 'seedanceModel' || !isSeedance25Model(task.model) || info.draft !== true) fail('来源必须为 Seedance 2.5 草稿任务');
  if (!['completed', 'succeeded'].includes(String(task.status))) fail('草稿成功后才能精渲');
  if (task.model !== input.model) fail('精渲模型必须与草稿模型一致');
  const account = info.seedance_account_context;
  if (!account || (Number(task.modelsellOwnerUserId) || null) !== input.ownerUserId || (Number(account.ownerUserId) || null) !== input.ownerUserId || account.baseUrl !== input.baseUrl) fail('请使用创建草稿时的 Modelsell 账号和执行模式');
  const createdAt = seedanceCreatedAt(info.created_at) || seedanceCreatedAt(task.createdAt);
  if (!createdAt || now >= new Date(createdAt).getTime() + 7 * 24 * 60 * 60 * 1000) fail('草稿已超过 7 天有效期，请重新生成草稿');
  return info;
}
