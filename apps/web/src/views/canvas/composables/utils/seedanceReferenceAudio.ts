export type SeedanceReferenceAudioMeta = {
  url: string
  duration?: number
  size?: number
  mimeType?: string
  name?: string
}

export type SeedanceReferenceAudioValidation = {
  ok: boolean
  message: string
}

const MAX_AUDIO_COUNT = 3
const MIN_AUDIO_SECONDS = 2
const MAX_SINGLE_AUDIO_SECONDS = 15
const MAX_TOTAL_AUDIO_SECONDS = 15
const MAX_AUDIO_BYTES = 15 * 1024 * 1024

function cleanUrl(url: any) {
  return String(url || '').replace(/`/g, '').trim()
}

function isAllowedAudio(meta: SeedanceReferenceAudioMeta) {
  const mime = String(meta.mimeType || '').toLowerCase()
  const name = String(meta.name || meta.url || '').toLowerCase().split('?')[0]
  return mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/wav' || mime === 'audio/x-wav' || name.endsWith('.mp3') || name.endsWith('.wav')
}

export function normalizeSeedanceReferenceAudioMetas(input: SeedanceReferenceAudioMeta[] | undefined | null, maxCount = MAX_AUDIO_COUNT): SeedanceReferenceAudioMeta[] {
  const seen = new Set<string>()
  const out: SeedanceReferenceAudioMeta[] = []
  for (const item of Array.isArray(input) ? input : []) {
    const url = cleanUrl(item?.url)
    if (!url || seen.has(url)) continue
    seen.add(url)
    out.push({ ...item, url })
    if (out.length >= maxCount) break
  }
  return out
}

export function validateSeedanceReferenceAudios(input: SeedanceReferenceAudioMeta[] | undefined | null, options: { hasVisualReference: boolean }): SeedanceReferenceAudioValidation {
  const metas = normalizeSeedanceReferenceAudioMetas(input)
  if (!metas.length) return { ok: true, message: '' }
  if (!options.hasVisualReference) return { ok: false, message: '参考音频需要同时提供参考图或参考视频' }
  if (metas.length > MAX_AUDIO_COUNT) return { ok: false, message: '参考音频最多支持 3 段' }

  let total = 0
  for (const meta of metas) {
    if (!isAllowedAudio(meta)) return { ok: false, message: '参考音频仅支持 mp3/wav 格式' }
    if (typeof meta.size === 'number' && meta.size > MAX_AUDIO_BYTES) return { ok: false, message: '单段参考音频不能超过 15MB' }
    const duration = Number(meta.duration)
    if (!Number.isFinite(duration) || duration <= 0) return { ok: false, message: '参考音频时长未知，请重新上传或更换音频' }
    if (duration < MIN_AUDIO_SECONDS) return { ok: false, message: '单段参考音频不能短于 2 秒' }
    if (duration > MAX_SINGLE_AUDIO_SECONDS) return { ok: false, message: '单段参考音频不能超过 15 秒' }
    total += duration
  }
  if (total > MAX_TOTAL_AUDIO_SECONDS) return { ok: false, message: '参考音频总时长不能超过 15 秒' }
  return { ok: true, message: '' }
}

export function formatAudioDuration(seconds: any) {
  const n = Number(seconds)
  if (!Number.isFinite(n) || n <= 0) return '未知'
  return `${Math.round(n * 10) / 10}s`
}

export function formatAudioSize(bytes: any) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return '未知'
  if (n >= 1024 * 1024) return `${Math.round((n / 1024 / 1024) * 10) / 10}MB`
  return `${Math.round(n / 1024)}KB`
}
