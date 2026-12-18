function normalizeValue(value: any): any {
  if (Array.isArray(value)) return value.map(normalizeValue)
  if (!value || typeof value !== 'object') return value
  const out: Record<string, any> = {}
  for (const key of Object.keys(value).sort()) {
    if (key === 'time') continue
    const next = normalizeValue(value[key])
    if (next === undefined) continue
    out[key] = next
  }
  return out
}

export function normalizeVideoGenInfoForCompare(info: any): Record<string, any> {
  return normalizeValue((info && typeof info === 'object') ? info : {})
}

export function hasMeaningfulVideoGenInfoChange(prev: any, next: any): boolean {
  return JSON.stringify(normalizeVideoGenInfoForCompare(prev)) !== JSON.stringify(normalizeVideoGenInfoForCompare(next))
}
