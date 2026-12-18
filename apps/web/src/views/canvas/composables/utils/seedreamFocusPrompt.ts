export interface SeedreamFocusReference {
  label: string
  sourceNodeId: string
  sourceUrl?: string
  /** Canvas focus selections store image-relative coordinates in [0, 1]. */
  point: { x: number; y: number }
}

export function normalizeSeedreamFocusPoint(point: { x: number; y: number }): [number, number] | null {
  if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null
  const normalize = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 1000)
  return [normalize(point.x), normalize(point.y)]
}

function semanticInstruction(labels: string[]): string {
  return labels.length === 1
    ? `(Focus on the "${labels[0]}" area of the reference image, apply the modifications specifically to this element)`
    : `(Focus on these areas of the reference image: ${labels.map(label => `"${label}"`).join(', ')}. Apply modifications specifically to these elements)`
}

/** Match the final submitted image order; never attach a coordinate to an unrelated image. */
export function buildSeedreamFocusInstruction(
  focusRefs: SeedreamFocusReference[],
  referenceImages: string[],
  resolveSourceUrl: (nodeId: string) => string,
): string {
  const targets: string[] = []
  const fallbackLabels: string[] = []
  for (const focus of focusRefs) {
    const label = String(focus.label || '').trim()
    if (!label) continue
    let sourceUrl = ''
    try { sourceUrl = String(resolveSourceUrl(focus.sourceNodeId) || '').trim() } catch {}
    const referenceIndex = sourceUrl ? referenceImages.indexOf(sourceUrl) : -1
    const point = normalizeSeedreamFocusPoint(focus.point)
    // A stored selection belongs to its original image even if that node has since regenerated.
    const staleSelection = !!focus.sourceUrl && focus.sourceUrl.trim() !== sourceUrl
    if (referenceIndex < 0 || !point || staleSelection) {
      fallbackLabels.push(label)
      continue
    }
    targets.push(`图 ${referenceIndex + 1} <point>${point.join(' ')}</point> "${label}"`)
  }
  const instructions: string[] = []
  if (targets.length) {
    instructions.push(`(Focus on ${targets.join(', ')}. Apply the requested modifications specifically to these elements and preserve the surrounding image content.)`)
  }
  if (fallbackLabels.length) instructions.push(semanticInstruction([...new Set(fallbackLabels)]))
  if (instructions.length) {
    instructions.push('Red selection marks are annotations, not image content. Remove any red selection marks from the output.')
  }
  return instructions.join(' ')
}
