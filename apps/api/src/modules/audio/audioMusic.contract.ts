import { HttpException, HttpStatus } from '@nestjs/common';

export const AUDIO_MUSIC_TOOLS = [
  { operation: 'music', model: 'suno_music', displayName: '歌曲创作', enabled: true, href: '/music' },
  { operation: 'lyrics', model: 'suno_lyrics', displayName: '歌词生成', enabled: false, maxTextLength: 2000, description: '根据主题生成歌词，用于后续歌曲创作。', disabledReason: '当前网关的歌词任务完成后未返回歌词，待通道修复后开放。' },
  { operation: 'stem', model: 'suno_stem', displayName: '音轨分离', enabled: false, description: '使用已生成歌曲的 clip_id 分离人声或伴奏。', disabledReason: '当前网关暂未完整支持音轨分离，待通道支持后开放。' },
  { operation: 'wav', model: 'suno_wav', displayName: 'WAV 导出', enabled: false, disabledReason: '当前网关尚未开放 Suno WAV 接口。' },
  { operation: 'timing', model: 'suno_timing', displayName: '歌词时间线', enabled: false, disabledReason: '当前网关尚未开放 Suno 歌词时间线接口。' },
  { operation: 'upload', model: 'suno_upload', displayName: '上传到 Suno', enabled: false, disabledReason: '当前网关尚未开放 Suno 音频上传接口。' },
];

export function buildAudioMusicRequest(input: any) {
  if (input?.operation === 'lyrics') {
    const prompt = String(input.prompt || '').trim();
    if (!prompt || prompt.length > 2000) throw new HttpException('请输入 1–2000 字的歌词主题', HttpStatus.BAD_REQUEST);
    return { operation: 'lyrics', model: 'suno_lyrics', path: '/suno/submit/lyrics', payload: { prompt }, text: prompt };
  }
  if (input?.operation === 'stem') {
    const clipId = String(input.clipId || '').trim();
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(clipId)) throw new HttpException('请输入有效的歌曲 clip_id 或任务 ID', HttpStatus.BAD_REQUEST);
    const stemType = String(input.stemType || 'vocals');
    if (!['vocals', 'instrumental'].includes(stemType)) throw new HttpException('音轨类型仅支持人声或伴奏', HttpStatus.BAD_REQUEST);
    return {
      operation: 'stem', model: 'suno_stem', path: '/suno/submit/music',
      payload: { mv: 'chirp-hawk', task: 'gen_stem', continue_clip_id: clipId, stem_task: stemType }, text: clipId,
    };
  }
  throw new HttpException('当前音乐工具未开放此操作', HttpStatus.BAD_REQUEST);
}

export function unwrapAudioMusicResponse(response: any) {
  if (!response || typeof response !== 'object' || response.error || response.success === false ||
    (response.code !== undefined && !['success', 200, '200', 0, '0'].includes(response.code))) {
    throw new HttpException(String(response?.error?.message || response?.message || response?.msg || 'Suno 接口返回错误'), HttpStatus.BAD_GATEWAY);
  }
  return response.data ?? response;
}

export function audioMusicTaskIds(data: any): string[] {
  const values = Array.isArray(data) ? data : [data];
  const ids = values.map(value => typeof value === 'string' ? value : value?.task_id || value?.taskId || value?.id)
    .map(value => String(value || '')).filter(Boolean);
  if (!ids.length || ids.some(id => !/^[A-Za-z0-9_-]{1,128}$/.test(id)) || ids.length > 10) {
    throw new HttpException('Suno 未返回有效任务 ID', HttpStatus.BAD_GATEWAY);
  }
  return Array.from(new Set(ids));
}

export function normalizeAudioMusicTask(data: any) {
  const task = Array.isArray(data) ? data[0] : data;
  const status = String(task?.status || task?.state || '').toUpperCase();
  if (['FAILURE', 'FAILED', 'ERROR'].includes(status)) {
    return { state: 'failure', reason: String(task.fail_reason || task.error_message || task.message || 'Suno 任务失败'), outputs: [] };
  }
  if (!['SUCCESS', 'COMPLETED', 'COMPLETE', 'SUCCEEDED'].includes(status)) return { state: 'pending', outputs: [] };
  let content = task?.data ?? task?.output ?? task?.clips ?? [];
  if (typeof content === 'string') {
    try { content = JSON.parse(content); } catch { content = [{ text: content }]; }
  }
  const rows = Array.isArray(content) ? content : content?.clips ? Object.values(content.clips) :
    content && typeof content === 'object' ?
      ('audio_url' in content || 'audioUrl' in content || 'text' in content || 'lyrics' in content || 'prompt' in content || 'title' in content || 'id' in content ? [content] : Object.values(content)) : [];
  const outputs = rows.map((row: any) => ({
    clipId: String(row.id || row.clip_id || ''), title: String(row.title || ''),
    text: String(row.text || row.lyrics || row.metadata?.prompt || row.prompt || ''),
    audioUrl: String(row.audio_url || row.audioUrl || ''),
    stemType: String(row.stem_type || row.stem_task || ''),
  }));
  if (!outputs.length && task?.text) outputs.push({ clipId: '', title: String(task.title || ''), text: String(task.text), audioUrl: '', stemType: '' });
  return { state: 'success', outputs };
}
