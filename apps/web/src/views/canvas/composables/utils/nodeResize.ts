type ResizeChange = {
  type?: string
  dimensions?: { width?: number; height?: number } | null
  resizing?: boolean
}

function toPx(value: any): string | null {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return null
  return `${Math.round(n)}px`
}

export function buildResizeStylePatch(change: ResizeChange): Record<string, string> | null {
  if (!change || change.type !== 'dimensions') return null
  const width = toPx(change.dimensions?.width)
  const height = toPx(change.dimensions?.height)
  if (!width || !height) return null
  return { width, height }
}

export function isResizeCommit(change: ResizeChange): boolean {
  return !!change && change.type === 'dimensions' && change.resizing === false
}

export function isResizeInProgress(change: ResizeChange): boolean {
  return !!change && change.type === 'dimensions' && change.resizing === true
}

export function isDimensionsChange(change: any): boolean {
  return !!change && change.type === 'dimensions'
}

export function getResizeChangeId(change: any): string | null {
  if (!isDimensionsChange(change)) return null
  const id = String(change?.id || '').trim()
  return id || null
}

export function isOnlyActiveResizeChanges(changes: any[]): boolean {
  const list = Array.isArray(changes) ? changes : []
  return list.length > 0 && list.every((change) => isResizeInProgress(change))
}

export function mergeDimensionStyle(prevStyle: any, stylePatch: Record<string, string> | null): Record<string, any> {
  return { ...((prevStyle && typeof prevStyle === 'object') ? prevStyle : {}), ...(stylePatch || {}) }
}

function toPositiveNumber(value: any): number {
  const n = Number(String(value ?? '').replace('px', ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function resolveMediaLoadedSize(args: {
  prevStyle: Record<string, any> | null | undefined
  naturalWidth: number
  naturalHeight: number
  measuredWidth?: number
  fallbackWidth: number
  minHeight: number
}): { style: Record<string, any>; height: number; changed: boolean } | null {
  const prevStyle = (args.prevStyle && typeof args.prevStyle === 'object') ? args.prevStyle : {}
  const naturalWidth = Number(args.naturalWidth || 0)
  const naturalHeight = Number(args.naturalHeight || 0)
  if (!Number.isFinite(naturalWidth) || !Number.isFinite(naturalHeight) || naturalWidth <= 0 || naturalHeight <= 0) return null

  const prevWidth = toPositiveNumber(prevStyle.width)
  const measuredWidth = toPositiveNumber(args.measuredWidth)
  const fallbackWidth = toPositiveNumber(args.fallbackWidth)
  const width = prevWidth || measuredWidth || fallbackWidth
  if (!width) return null

  const computedHeight = Math.max(Number(args.minHeight || 0), Math.round(width * (naturalHeight / naturalWidth)))
  const prevHeight = toPositiveNumber(prevStyle.height)
  if (prevStyle.height) {
    return { style: { ...prevStyle }, height: prevHeight || computedHeight, changed: false }
  }

  return {
    style: { ...prevStyle, height: `${computedHeight}px` },
    height: computedHeight,
    changed: true,
  }
}
