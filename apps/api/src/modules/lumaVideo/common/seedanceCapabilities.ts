import { isSeedance2Model, isSeedance20FastModel, isSeedance20MiniModel, isSeedance25Model } from './seedanceModel';

/** Intersect stored channel options with the model's supported parameter ranges. */
export function normalizeSeedanceCapabilities(model: string, raw: Record<string, any> = {}): Record<string, any> {
  const runtimeModel = raw.runtimeModel || model;
  if (!isSeedance2Model(runtimeModel)) return raw;
  const is25 = isSeedance25Model(runtimeModel);
  const maxDuration = is25 ? 30 : 15;
  const resolutions = is25 ? ['480p', '720p', '1080p']
    : isSeedance20FastModel(runtimeModel) || isSeedance20MiniModel(runtimeModel) ? ['480p', '720p']
      : ['480p', '720p', '1080p', '4k'];
  const out = { ...raw };
  out.supportsDraft = is25;
  if (Array.isArray(raw.durations)) {
    out.durations = raw.durations.map(Number).filter(value => Number.isInteger(value) && (value === -1 || (value >= 4 && value <= maxDuration)));
    if (!out.durations.length) out.durations = [5];
  }
  if (Array.isArray(raw.resolutions)) {
    out.resolutions = raw.resolutions.map(value => String(value).toLowerCase()).filter(value => resolutions.includes(value));
    if (!out.resolutions.length) out.resolutions = ['720p'];
  }
  for (const [support, count, limit] of [
    ['supportsRefImages', 'maxRefImages', is25 ? 30 : 9],
    ['supportsRefVideo', 'maxRefVideos', is25 ? 10 : 3],
    ['supportsAudio', 'maxRefAudios', is25 ? 10 : 3],
  ] as const) {
    if (raw[support]) {
      const configured = Number(raw[count]);
      out[count] = Number.isInteger(configured) && configured > 0 ? Math.min(configured, limit) : limit;
    }
  }
  if (!is25) {
    out.taskTypes = [];
    out.outputFormats = [];
    out.supportsAudioOnly = false;
  }
  return out;
}
