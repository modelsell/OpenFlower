export function pickNonOverlappingCanvasPosition(args: {
  base: { x: number; y: number }
  existing: Array<{ position?: { x?: number; y?: number } | null }>
  ordinal?: number
  stepX?: number
  stepY?: number
}) {
  const base = args.base || { x: 0, y: 0 }
  const stepX = Number(args.stepX || 280)
  const stepY = Number(args.stepY || 220)
  const occupied = new Set<string>()
  for (const item of args.existing || []) {
    const x = Number(item?.position?.x || 0)
    const y = Number(item?.position?.y || 0)
    occupied.add(`${Math.round(x / stepX)}:${Math.round(y / stepY)}`)
  }
  const start = Math.max(0, Number(args.ordinal || 0))
  for (let i = 0; i < 80; i++) {
    const offset = start + i
    const x = Number(base.x || 0) + (offset % 4) * stepX
    const y = Number(base.y || 0) + Math.floor(offset / 4) * stepY
    const key = `${Math.round(x / stepX)}:${Math.round(y / stepY)}`
    if (!occupied.has(key)) return { x, y }
  }
  return { x: Number(base.x || 0) + start * 24, y: Number(base.y || 0) + start * 24 }
}
