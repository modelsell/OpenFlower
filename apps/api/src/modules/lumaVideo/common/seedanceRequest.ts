import { HttpException, HttpStatus } from '@nestjs/common';
import { isSeedance20FastModel, isSeedance20MiniModel } from './seedanceModel';

export type SeedanceTaskType = 'auto' | 'reference' | 'edit' | 'extend';
export type SeedanceMediaMeta = { url?: string; duration?: number; size?: number; mimeType?: string; name?: string };
export type SeedanceContent = {
  type: 'text' | 'image_url' | 'video_url' | 'audio_url' | 'draft_task';
  text?: string;
  image_url?: { url: string };
  video_url?: { url: string };
  audio_url?: { url: string };
  draft_task?: { id: string };
  role?: 'reference_image' | 'first_frame' | 'last_frame' | 'reference_video' | 'reference_audio';
};

export interface SeedanceVideoRequest {
  model: string;
  prompt?: string;
  draft?: boolean;
  draft_task_id?: string;
  service_tier?: 'default' | 'flex';
  duration?: number | string;
  resolution?: string;
  aspect_ratio?: string;
  ratio?: string;
  images?: string[];
  head_image?: string;
  tail_image?: string;
  reference_video_urls?: string[];
  reference_audio_urls?: string[];
  audio_url?: string;
  reference_video_metas?: SeedanceMediaMeta[];
  reference_audio_metas?: SeedanceMediaMeta[];
  generate_audio?: boolean;
  watermark?: boolean;
  // Accepted for old clients; native requests never upload to the asset library.
  use_real_person?: boolean;
  omni_reference_task_type?: SeedanceTaskType;
  output_format?: 'mp4' | 'mov';
  return_last_frame?: boolean;
  tools?: Array<{ type: 'web_search' }>;
  content?: SeedanceContent[];
  callback_url?: string;
  priority?: number;
  execution_expires_after?: number;
  safety_identifier?: string;
}

type SeedanceVersion = '2.0' | '2.5';
const failure = (version: SeedanceVersion) => (message: string): never => { throw new HttpException(`Seedance ${version}：${message}`, HttpStatus.BAD_REQUEST); };
const clean = (value: unknown) => String(value ?? '').replace(/`/g, '').trim();
const mediaUrl = (value: unknown, fail: (message: string) => never) => {
  const url = clean(value);
  if (url && !/^(https?:\/\/|asset:\/\/|data:(?:image|audio)\/)/i.test(url)) fail('素材必须是公网 URL、asset 引用或图片/音频 Data URL');
  return url;
};
const urls = (value: unknown, fail: (message: string) => never): string[] => {
  if (value == null) return [];
  if (!Array.isArray(value)) fail('参考素材必须使用数组');
  return (value as unknown[]).map(value => mediaUrl(value, fail)).filter(Boolean);
};

export function normalizeSeedanceRequest(body: Record<string, any>, version: SeedanceVersion): SeedanceVideoRequest {
  const fail = failure(version);
  const is25 = version === '2.5';
  if (body.draft != null && typeof body.draft !== 'boolean') fail('draft 必须为布尔值');
  const draftContent = Array.isArray(body.content) ? body.content.filter((item: any) => item?.type === 'draft_task') : [];
  const hasDraftTask = body.draft_task_id != null || draftContent.length > 0;
  if (!is25 && (body.draft === true || hasDraftTask)) fail('草稿模式仅支持 Seedance 2.5');
  if (hasDraftTask) return normalizeSeedanceFinalRequest(body, fail);
  const maxDuration = is25 ? 30 : 15;
  const hasContent = Array.isArray(body.content) && body.content.length > 0;
  const legacyFrames = !hasContent && body.image_url && body.image_tail && !body.head_image && !body.first_frame_url;
  const duration = Number(body.duration ?? body.seconds ?? (is25 ? -1 : 5));
  if (body.duration != null && body.seconds != null && Number(body.duration) !== Number(body.seconds)) fail('duration 与 seconds 必须一致');
  if (!Number.isInteger(duration) || (duration !== -1 && (duration < 4 || duration > maxDuration))) fail(`时长必须为自动（-1）或 4–${maxDuration} 秒的整数`);
  const ratio = clean(body.ratio || body.aspect_ratio || 'adaptive');
  if (!['adaptive', '16:9', '4:3', '1:1', '3:4', '9:16', '21:9'].includes(ratio)) fail('画面比例不受支持');
  const resolution = clean(body.resolution || (body.draft === true ? '480p' : '720p')).toLowerCase();
  const resolutions = is25 ? ['480p', '720p', '1080p'] : isSeedance20FastModel(body.model) || isSeedance20MiniModel(body.model) ? ['480p', '720p'] : ['480p', '720p', '1080p', '4k'];
  if (!resolutions.includes(resolution)) fail(`该模型清晰度仅支持 ${resolutions.join('、')}`);
  if (body.draft === true && resolution !== '480p') fail('草稿模式仅支持 480p');
  const taskType = clean(body.omni_reference_task_type || 'auto') as SeedanceTaskType;
  if (!is25 && body.omni_reference_task_type != null) fail('omni_reference_task_type 仅支持 Seedance 2.5');
  if (!['auto', 'reference', 'edit', 'extend'].includes(taskType)) fail('任务类型必须为 auto、reference、edit 或 extend');
  const request: SeedanceVideoRequest = {
    model: clean(body.model), prompt: String(body.prompt ?? body.user_prompt ?? '').trim(), duration, ratio, aspect_ratio: ratio, resolution,
    ...(is25 ? { omni_reference_task_type: taskType } : {}),
    images: hasContent ? [] : urls(body.images ?? body.reference_image_urls ?? (body.image_url && !legacyFrames ? [body.image_url] : []), fail),
    head_image: hasContent ? '' : mediaUrl(body.head_image || body.first_frame_url || (legacyFrames ? body.image_url : ''), fail),
    tail_image: hasContent ? '' : mediaUrl(body.tail_image || body.last_frame_url || body.image_tail, fail),
    reference_video_urls: hasContent ? [] : urls(body.reference_video_urls, fail),
    reference_audio_urls: hasContent ? [] : urls(body.reference_audio_urls ?? body.audio_urls ?? (body.audio_url || body.audioUrl ? [body.audio_url || body.audioUrl] : []), fail),
    reference_audio_metas: Array.isArray(body.reference_audio_metas) ? body.reference_audio_metas : [],
    reference_video_metas: Array.isArray(body.reference_video_metas) ? body.reference_video_metas : [],
  };
  if (body.draft != null) request.draft = body.draft;
  copySeedanceOutputOptions(body, request, fail, is25);
  for (const key of ['generate_audio'] as const) {
    if (body[key] != null) {
      if (typeof body[key] !== 'boolean') fail(`${key} 必须为布尔值`);
      request[key] = body[key];
    }
  }
  if (body.tools != null) {
    if (!Array.isArray(body.tools) || body.tools.some((tool: any) => tool?.type !== 'web_search')) fail('仅支持 web_search 检索工具');
    request.tools = body.tools.length ? [{ type: 'web_search' }] : [];
  }
  if (body.content != null) {
    if (!Array.isArray(body.content) || !body.content.length) fail('content 必须为非空数组');
    request.content = body.content.map((item: any): SeedanceContent => {
      if (item?.type === 'text') return { type: 'text', text: String(item.text ?? '').trim() };
      const type = item?.type;
      if (!['image_url', 'video_url', 'audio_url'].includes(type)) fail('content 素材类型不受支持');
      const url = mediaUrl(item[type]?.url, fail);
      if (!url) fail('content 素材 URL 不能为空');
      const role = item.role || (type === 'image_url' ? 'reference_image' : type === 'video_url' ? 'reference_video' : 'reference_audio');
      const allowedRoles = type === 'image_url' ? ['reference_image', 'first_frame', 'last_frame'] : [type === 'video_url' ? 'reference_video' : 'reference_audio'];
      if (!allowedRoles.includes(role)) fail('content 素材角色不受支持');
      return { type, [type]: { url }, role } as SeedanceContent;
    });
  }
  validateSeedanceContent(request, version);
  return request;
}

const inheritedSeedanceFields = ['prompt', 'user_prompt', 'duration', 'seconds', 'ratio', 'aspect_ratio', 'seed', 'generate_audio', 'omni_reference_task_type', 'tools', 'images', 'image_url', 'image_tail', 'head_image', 'tail_image', 'first_frame_url', 'last_frame_url', 'reference_image_urls', 'reference_video_urls', 'reference_audio_urls', 'audio_url', 'audioUrl', 'audio_urls', 'reference_video_metas', 'reference_audio_metas'];

function normalizeSeedanceFinalRequest(body: Record<string, any>, fail: (message: string) => never): SeedanceVideoRequest {
  if (body.draft === true) fail('精渲任务必须设置 draft: false');
  const content = body.content;
  if (content != null && (!Array.isArray(content) || content.length !== 1 || content[0]?.type !== 'draft_task')) fail('精渲 content 只能包含一个 draft_task');
  const contentId = content?.[0]?.draft_task?.id;
  if (body.draft_task_id != null && typeof body.draft_task_id !== 'string') fail('draft_task_id 必须为任务 ID 字符串');
  if (contentId != null && typeof contentId !== 'string') fail('draft_task.id 必须为任务 ID 字符串');
  const taskId = clean(body.draft_task_id ?? contentId);
  if (!taskId) fail('请提供草稿任务 ID');
  if (!/^task_[A-Za-z0-9_-]+$/.test(taskId)) fail('请使用 Modelsell 返回的公开 task_ 草稿任务 ID');
  if (body.draft_task_id != null && contentId != null && clean(body.draft_task_id) !== clean(contentId)) fail('草稿任务 ID 必须一致');
  for (const key of inheritedSeedanceFields) if (body[key] != null) fail(`精渲自动继承草稿参数，不能重新传入 ${key}`);
  const resolution = clean(body.resolution || '1080p').toLowerCase();
  if (resolution !== '1080p') fail('草稿精渲仅支持 1080p');
  if (body.service_tier != null && body.service_tier !== 'default') fail('草稿精渲 service_tier 仅支持 default');
  const request: SeedanceVideoRequest = { model: clean(body.model), draft: false, draft_task_id: taskId, resolution, content: [{ type: 'draft_task', draft_task: { id: taskId } }] };
  copySeedanceOutputOptions(body, request, fail, true);
  return request;
}

function copySeedanceOutputOptions(body: Record<string, any>, request: SeedanceVideoRequest, fail: (message: string) => never, is25: boolean) {
  if (body.output_format != null && body.output_format !== '') {
    if (!is25) fail('output_format 仅支持 Seedance 2.5');
    if (!['mp4', 'mov'].includes(body.output_format)) fail('输出格式必须为 mp4 或 mov');
    request.output_format = body.output_format;
  }
  for (const key of ['watermark', 'return_last_frame'] as const) {
    if (body[key] != null) {
      if (typeof body[key] !== 'boolean') fail(`${key} 必须为布尔值`);
      request[key] = body[key];
    }
  }
  if (body.service_tier != null) {
    if (!['default', 'flex'].includes(body.service_tier)) fail('service_tier 必须为 default 或 flex');
    if (is25 && body.service_tier !== 'default') fail('Seedance 2.5 service_tier 仅支持 default');
    request.service_tier = body.service_tier;
  }
  if (body.priority != null && (!Number.isInteger(body.priority) || body.priority < 0 || body.priority > 9)) fail('priority 必须为 0–9 的整数');
  if (body.execution_expires_after != null && (!Number.isInteger(body.execution_expires_after) || body.execution_expires_after < 3600 || body.execution_expires_after > 259200)) fail('execution_expires_after 必须为 3600–259200 的整数');
  if (body.safety_identifier != null && (typeof body.safety_identifier !== 'string' || body.safety_identifier.length > 64)) fail('safety_identifier 必须为最多 64 字符的字符串');
  for (const key of ['callback_url', 'priority', 'execution_expires_after', 'safety_identifier'] as const) if (body[key] != null) (request as any)[key] = body[key];
}

export function seedanceContent(request: SeedanceVideoRequest): SeedanceContent[] {
  if (request.content?.length) return request.content;
  const content: SeedanceContent[] = request.prompt ? [{ type: 'text', text: request.prompt }] : [];
  if (request.head_image) content.push({ type: 'image_url', image_url: { url: request.head_image }, role: 'first_frame' });
  if (request.tail_image) content.push({ type: 'image_url', image_url: { url: request.tail_image }, role: 'last_frame' });
  for (const url of request.images || []) content.push({ type: 'image_url', image_url: { url }, role: 'reference_image' });
  for (const url of request.reference_video_urls || []) content.push({ type: 'video_url', video_url: { url }, role: 'reference_video' });
  for (const url of request.reference_audio_urls?.length ? request.reference_audio_urls : request.audio_url ? [request.audio_url] : []) content.push({ type: 'audio_url', audio_url: { url }, role: 'reference_audio' });
  return content;
}

type SeedanceNativePayload = Pick<SeedanceVideoRequest, 'model' | 'draft' | 'service_tier' | 'resolution' | 'ratio' | 'generate_audio' | 'watermark' | 'omni_reference_task_type' | 'output_format' | 'return_last_frame' | 'tools' | 'callback_url' | 'priority' | 'execution_expires_after' | 'safety_identifier'> & { content: SeedanceContent[]; duration?: number };

export function buildSeedanceNativePayload(request: SeedanceVideoRequest): SeedanceNativePayload {
  const payload: SeedanceNativePayload = {
    model: request.model,
    content: seedanceContent(request),
  };
  if (request.duration != null) payload.duration = Number(request.duration);
  if (request.resolution) payload.resolution = request.resolution;
  if (request.ratio || request.aspect_ratio) payload.ratio = request.ratio || request.aspect_ratio;
  for (const key of ['draft', 'service_tier', 'generate_audio', 'watermark', 'omni_reference_task_type', 'output_format', 'return_last_frame', 'tools', 'callback_url', 'priority', 'execution_expires_after', 'safety_identifier'] as const) {
    if (request[key] !== undefined) (payload as any)[key] = request[key];
  }
  return payload;
}

function validateSeedanceContent(request: SeedanceVideoRequest, version: SeedanceVersion) {
  const fail = failure(version);
  const is25 = version === '2.5';
  const maxImages = is25 ? 30 : 9;
  const maxMedia = is25 ? 10 : 3;
  const content = seedanceContent(request);
  if (!content.some(item => item.type !== 'text' || item.text)) fail('请提供提示词或参考素材');
  const first = content.filter(item => item.role === 'first_frame');
  const last = content.filter(item => item.role === 'last_frame');
  const images = content.filter(item => item.type === 'image_url');
  const videos = content.filter(item => item.type === 'video_url');
  const audios = content.filter(item => item.type === 'audio_url');
  if (images.length > maxImages || videos.length > maxMedia || audios.length > maxMedia) fail(`最多支持 ${maxImages} 张图片、${maxMedia} 个视频和 ${maxMedia} 段音频`);
  if (!is25 && audios.length && !images.length && !videos.length) fail('参考音频需要同时提供参考图或参考视频');
  if (first.length > 1 || last.length > 1 || (last.length && !first.length)) fail('首尾帧模式需要一张首帧和最多一张尾帧');
  if (first.length || last.length) {
    if (content.some(item => item.role?.startsWith('reference_'))) fail('首尾帧不能与全模态参考素材混用');
    if (is25 && request.ratio !== 'adaptive') fail('首帧和首尾帧任务的画面比例必须为 adaptive');
  }
  if (request.omni_reference_task_type === 'edit' || request.omni_reference_task_type === 'extend') {
    if (!videos.length) fail('编辑和延长任务必须提供参考视频');
    if (request.ratio !== 'adaptive') fail('编辑和延长任务的画面比例必须为 adaptive');
    if (request.omni_reference_task_type === 'edit' && request.duration !== -1) fail('编辑任务时长必须为自动（-1）');
  }
  for (const item of videos) if (/^data:/i.test(item.video_url!.url)) fail('参考视频不支持 Data URL');
  validateMediaMetas(videos.map(item => item.video_url!.url), request.reference_video_metas || [], '视频', request.omni_reference_task_type === 'edit' ? 4 : 2, 200, is25 ? 30 : 15, fail);
  validateMediaMetas(audios.map(item => item.audio_url!.url), request.reference_audio_metas || [], '音频', 2, 15, is25 ? 30 : 15, fail);
}

function validateMediaMetas(mediaUrls: string[], metas: SeedanceMediaMeta[], label: string, minimumSeconds: number, maxMegabytes: number, maxSeconds: number, fail: (message: string) => never) {
  let total = 0;
  for (const url of mediaUrls) {
    const meta = metas.find(item => clean(item?.url) === url);
    // Pasted URLs may have no local metadata; the upstream validates the media itself.
    if (!meta) continue;
    if (meta.size != null && (!Number.isFinite(Number(meta.size)) || Number(meta.size) > maxMegabytes * 1024 * 1024)) fail(`单个${label}不能超过 ${maxMegabytes}MB`);
    if (meta.duration != null) {
      const duration = Number(meta.duration);
      if (!Number.isFinite(duration) || duration < minimumSeconds || duration > maxSeconds) fail(`单个${label}时长必须为 ${minimumSeconds}–${maxSeconds} 秒`);
      total += duration;
    }
    if (label === '音频' && (meta.mimeType || meta.name)) {
      const mime = clean(meta.mimeType).toLowerCase();
      const name = clean(meta.name || url).split('?')[0].toLowerCase();
      if (!['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave'].includes(mime) && !/\.(mp3|wav)$/.test(name)) fail('参考音频仅支持 mp3/wav 格式');
    }
  }
  if (total > maxSeconds) fail(`参考${label}总时长不能超过 ${maxSeconds} 秒`);
}
