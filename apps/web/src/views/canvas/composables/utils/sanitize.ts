export type NodePayload = {
  id?: string
  type?: string
  position?: { x: number; y: number } | [number, number] | any
  style?: Record<string, any>
  data?: Record<string, any>
  [key: string]: any
}

export const CANVAS_NODE_TYPES = new Set(['text', 'image', 'video', 'music', 'note', 'comment', 'group'])

export function isValidCanvasNodeType(type: any): boolean {
  return CANVAS_NODE_TYPES.has(String(type || '').trim())
}

function looksLikeImageUrl(value: string) {
  const v = String(value || '').split('?')[0].toLowerCase()
  return /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/.test(v)
}

function looksLikeVideoUrl(value: string) {
  const v = String(value || '').split('?')[0].toLowerCase()
  return /\.(mp4|webm|mov|m4v|avi|mkv)$/.test(v)
}

function looksLikeAudioUrl(value: string) {
  const v = String(value || '').split('?')[0].toLowerCase()
  return /\.(mp3|wav|m4a|aac|flac|ogg)$/.test(v)
}

export function inferCanvasNodeType(src: NodePayload): string {
  const rawType = String((src as any)?.type || '').trim()
  if (isValidCanvasNodeType(rawType)) return rawType
  const data = ((src as any)?.data || {}) as Record<string, any>
  const content = String(data.content || data.resultUrl || '').replace(/`/g, '').trim()
  if (data.threadId !== undefined || String((src as any)?.id || '').startsWith('cm_')) return 'comment'
  if (data.videoGenInfo || data.coverUrl || looksLikeVideoUrl(content)) return 'video'
  if (data.musicGenInfo || looksLikeAudioUrl(content)) return 'music'
  if (data.imgGenInfo || data.multiAngle || Array.isArray(data.contentImages) || looksLikeImageUrl(content)) return 'image'
  if (data.color) return 'note'
  return 'text'
}

export function sanitizeNodePayload(src: NodePayload): any {
  const posRaw: any = (src as any)?.position
  let px = 0, py = 0
  if (Array.isArray(posRaw) && posRaw.length >= 2) { px = Number(posRaw[0] || 0); py = Number(posRaw[1] || 0) }
  else { const pos = (posRaw || {}) as any; px = Number(pos?.x || 0); py = Number(pos?.y || 0) }
  const style = (src as any)?.style || {}
  const stw = (style as any)?.width
  const sth = (style as any)?.height
  const nextStyle: any = { ...style }
  if (typeof stw !== 'undefined') nextStyle.width = typeof stw === 'number' ? `${stw}px` : String(stw)
  if (typeof sth !== 'undefined') nextStyle.height = typeof sth === 'number' ? `${sth}px` : String(sth)
  const data = { ...(((src as any)?.data) || {}) }
  const out: any = { ...src, type: inferCanvasNodeType(src), position: { x: px, y: py } }
  out.style = nextStyle
  out.data = data
  delete out.computedPosition
  delete out.handleBounds
  delete out.dimensions
  delete out.selected
  delete out.dragging
  delete out.resizing
  delete out.initialized
  delete out.isParent
  delete out.events
  delete out.hidden
  return out
}

export function sanitizeNodes(arr: any[]): any[] {
  const ids = new Set<string>()
  const list = Array.isArray(arr) ? arr : []
  for (const n of list) {
    if (!n || typeof n !== 'object') continue
    const id = String((n as any).id || '').trim()
    if (id) ids.add(id)
  }

  // 预先计算列表中已存在的最大 zIndex，用于给无 zIndex 的节点分配递增值
  // 这样刷新页面后，已有层级的节点能相对保留其顺序关系
  let maxZ = 1
  for (const n of list) {
    const ez = (n as any)?.style?.zIndex ?? (n as any)?.zIndex
    if (ez !== undefined && ez !== null) {
      const z = Number(ez)
      if (!isNaN(z) && z > maxZ) maxZ = z
    }
  }
  // 无 zIndex 的节点（非 group/note）从 maxZ+1 开始顺序递增，确保它们出现在最顶层
  let nextAutoZ = maxZ + 1

  const seen = new Set<string>()
  const out: any[] = []
  for (const n of list) {
    if (!n || typeof n !== 'object') continue
    const id = String((n as any).id || '').trim()
    if (!id) continue
    const node = { id, ...sanitizeNodePayload(n as any) }
    if (!isValidCanvasNodeType((node as any).type)) {
      try {
        console.warn('[canvas-sanitize] dropped invalid node type', {
          id,
          type: String((node as any).type || ''),
        })
      } catch {}
      continue
    }
    const typeRepaired = String((n as any).type || '').trim() !== String((node as any).type || '').trim()
    if (typeRepaired) {
      try {
        console.warn('[canvas-sanitize] repaired invalid node type', {
          id,
          from: String((n as any).type || ''),
          to: String((node as any).type || ''),
        })
      } catch {}
    }
    if (typeRepaired && !(n as any).position) {
      const idx = out.length
      ; (node as any).position = { x: 80 + (idx % 4) * 280, y: 80 + Math.floor(idx / 4) * 220 }
    }
    // Restore VueFlow top-level hidden from data.ui.isHidden (visibility persistence)
    if ((node as any).data?.ui?.isHidden !== undefined) {
      ; (node as any).hidden = !!(node as any).data.ui.isHidden
    }
    const t = String((node as any)?.type || '')
    const existingZ = (n as any)?.style?.zIndex ?? (n as any)?.zIndex
    let z: number
    if (existingZ !== undefined && existingZ !== null) {
      // 已有 zIndex：保留原值
      z = Number(existingZ)
    } else if (t === 'group') {
      // group 固定置底
      z = -5
    } else if (t === 'note') {
      // note 保持低层级
      z = 1
    } else {
      // 其他类型（video/image/text/music 等）无 zIndex：动态分配，置于当前最顶层
      z = nextAutoZ++
    }
    ; (node as any).zIndex = z
    const st = (node as any).style || {}
      ; (node as any).style = { ...st, zIndex: z }
    const parentId = String((node as any).parentNode || '').trim()
    if (parentId && (!ids.has(parentId) || parentId === id)) {
      delete (node as any).parentNode
      delete (node as any).extent
      delete (node as any).expandParent
    }
    if (!seen.has(id)) { seen.add(id); out.push(node) }
  }
  out.sort((a: any, b: any) => {
    const za = Number((a as any)?.zIndex ?? (a as any)?.style?.zIndex ?? 0)
    const zb = Number((b as any)?.zIndex ?? (b as any)?.style?.zIndex ?? 0)
    if (za !== zb) return za - zb
    const ta = String((a as any)?.type || '')
    const tb = String((b as any)?.type || '')
    if (ta === 'group' && tb !== 'group') return -1
    if (tb === 'group' && ta !== 'group') return 1
    return 0
  })
  return out
}

export function sanitizeEdges(arr: any[], nodeIds: Set<string>): any[] {
  const seen = new Set<string>()
  const out: any[] = []
  const list = Array.isArray(arr) ? arr : []
  for (const e of list) {
    if (!e || typeof e !== 'object') continue
    const id = String((e as any).id || '').trim()
    const s = String((e as any).source || '').trim()
    const t = String((e as any).target || '').trim()
    if (!id || !s || !t) continue
    if (!nodeIds.has(s) || !nodeIds.has(t)) continue
    const edge: any = { ...(e as any), id, source: s, target: t }
    delete edge.hidden
    if (!seen.has(id)) { seen.add(id); out.push(edge) }
  }
  return out
}

export function idsEqual(a: any[], b: any[]) {
  if (!Array.isArray(a) || !Array.isArray(b)) return false
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    const ai = String((a[i] as any)?.id || '')
    const bi = String((b[i] as any)?.id || '')
    if (ai !== bi) return false
  }
  return true
}
