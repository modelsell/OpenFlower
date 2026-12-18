export type SeedanceReferenceAudioMeta = {
  url?: string;
  duration?: number;
  size?: number;
  mimeType?: string;
  name?: string;
};

export type SeedanceReferenceAudioValidation = {
  ok: boolean;
  message: string;
};

const MAX_AUDIO_COUNT = 3;
const MIN_AUDIO_SECONDS = 2;
const MAX_SINGLE_AUDIO_SECONDS = 15;
const MAX_TOTAL_AUDIO_SECONDS = 15;
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

function cleanUrl(url: any): string {
  return String(url || '').replace(/`/g, '').trim();
}

function isAllowedAudio(meta: SeedanceReferenceAudioMeta & { url: string }): boolean {
  const mime = String(meta.mimeType || '').toLowerCase();
  const name = String(meta.name || meta.url || '').toLowerCase().split('?')[0];
  return mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/wav' || mime === 'audio/x-wav' || name.endsWith('.mp3') || name.endsWith('.wav');
}

export function normalizeSeedanceReferenceAudioUrls(body: any): string[] {
  const raw = Array.isArray(body?.reference_audio_urls)
    ? body.reference_audio_urls
    : Array.isArray(body?.audio_urls)
      ? body.audio_urls
      : [];
  const source = raw.length ? raw : [body?.audio_url || body?.audioUrl || ''];
  const out: string[] = [];
  for (const item of source) {
    const url = cleanUrl(item);
    if (!url || out.includes(url)) continue;
    out.push(url);
    if (out.length >= MAX_AUDIO_COUNT) break;
  }
  return out;
}

export function normalizeSeedanceReferenceAudioMetas(input: any): Array<SeedanceReferenceAudioMeta & { url: string }> {
  const out: Array<SeedanceReferenceAudioMeta & { url: string }> = [];
  for (const item of Array.isArray(input) ? input : []) {
    const url = cleanUrl(item?.url);
    if (!url || out.some((x) => x.url === url)) continue;
    out.push({ ...item, url });
    if (out.length >= MAX_AUDIO_COUNT) break;
  }
  return out;
}

export function validateSeedanceReferenceAudioRequest(input: {
  audioUrls: string[];
  metas?: SeedanceReferenceAudioMeta[];
  hasVisualReference: boolean;
  advanced: boolean;
}): SeedanceReferenceAudioValidation {
  const urls = (Array.isArray(input.audioUrls) ? input.audioUrls : []).map(cleanUrl).filter(Boolean).slice(0, MAX_AUDIO_COUNT);
  if (!urls.length) return { ok: true, message: '' };
  if (!input.hasVisualReference) return { ok: false, message: 'Seedance参考音频需要同时提供参考图或参考视频' };
  const metas = normalizeSeedanceReferenceAudioMetas(input.metas || []);
  const metaByUrl = new Map(metas.map((meta) => [meta.url, meta]));
  let total = 0;
  for (const url of urls) {
    const meta = metaByUrl.get(url) || { url };
    if (!isAllowedAudio(meta)) return { ok: false, message: 'Seedance参考音频仅支持 mp3/wav 格式' };
    if (typeof meta.size === 'number' && meta.size > MAX_AUDIO_BYTES) return { ok: false, message: 'Seedance单段参考音频不能超过 15MB' };
    if (input.advanced) {
      const duration = Number(meta.duration);
      if (!Number.isFinite(duration) || duration <= 0) return { ok: false, message: 'Seedance参考音频时长未知，请重新上传或更换音频' };
      if (duration < MIN_AUDIO_SECONDS) return { ok: false, message: 'Seedance单段参考音频不能短于 2 秒' };
      if (duration > MAX_SINGLE_AUDIO_SECONDS) return { ok: false, message: 'Seedance单段参考音频不能超过 15 秒' };
      total += duration;
    }
  }
  if (input.advanced && total > MAX_TOTAL_AUDIO_SECONDS) return { ok: false, message: 'Seedance参考音频总时长不能超过 15 秒' };
  return { ok: true, message: '' };
}
