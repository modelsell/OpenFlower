export function isSeedance20Model(model: unknown): boolean {
  const value = String(model || '').toLowerCase();
  return value.includes('starvideo2.0') || value.includes('seedance-2-0') || value.includes('seedance-2.0');
}

export function isSeedance25Model(model: unknown): boolean {
  return /seedance-2(?:-|\.)5(?:\b|[-_])/i.test(String(model || ''));
}

/** 2.x shares the existing token settlement settings, including configured aliases. */
export function isSeedance2Model(model: unknown): boolean {
  return isSeedance20Model(model) || isSeedance25Model(model);
}

export function isSeedance20FastModel(model: unknown): boolean {
  const value = String(model || '').toLowerCase();
  return value.includes('starvideo2.0-fast') || /seedance-2(?:-|\.)0-fast/.test(value);
}

export function isSeedance20MiniModel(model: unknown): boolean {
  return /seedance-2(?:-|\.)0-mini/i.test(String(model || ''));
}

export function resolveSeedanceUpstreamModel(model: unknown): string {
  const value = String(model || '').trim();
  const normalized = value.toLowerCase();
  if (!normalized.includes('starvideo2.0')) return value;
  return normalized.includes('fast') ? 'doubao-seedance-2-0-fast-260128' : 'doubao-seedance-2-0-260128';
}
