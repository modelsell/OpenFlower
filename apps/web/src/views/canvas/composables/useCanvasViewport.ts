import { ref, type Ref } from 'vue'
import type { Edge, Node } from '@vue-flow/core'

export function useCanvasViewport(args: {
  canvasWrapRef: Ref<HTMLElement | null>
  nodes: Ref<Node[]>
  edges: Ref<Edge[]>
  viewport: Ref<{ x: number; y: number; zoom: number } | any>
  visibilityBuffer?: number
  getPinnedNodeIds: () => string[]
}) {
  const visibilitySyncing = ref(false)
  const visibilityRaf = ref<number | null>(null)
  const viewportHasNodes = ref(true)
  const visibilityBuffer = typeof args.visibilityBuffer === 'number' ? args.visibilityBuffer : 320

  function getNodeSize(n: any) {
    const st = (n as any)?.style || {}
    const wRaw = (n as any)?.dimensions?.width ?? (n as any)?.width ?? (st as any)?.width
    const hRaw = (n as any)?.dimensions?.height ?? (n as any)?.height ?? (st as any)?.height
    const w = typeof wRaw === 'string' ? parseFloat(wRaw) : Number(wRaw || 0)
    const h = typeof hRaw === 'string' ? parseFloat(hRaw) : Number(hRaw || 0)
    return { w: Number.isFinite(w) && w > 0 ? w : 200, h: Number.isFinite(h) && h > 0 ? h : 120 }
  }

  function updateViewportVisibility() {
    try {
      const el = args.canvasWrapRef.value
      if (!el) return
      const w = el.clientWidth || window.innerWidth
      const h = el.clientHeight || window.innerHeight
      const vp = args.viewport.value || { x: 0, y: 0, zoom: 1 }
      const zoom = Number(vp.zoom || 1) || 1
      const buf = visibilityBuffer / zoom
      const left = (-Number(vp.x || 0)) / zoom - buf
      const top = (-Number(vp.y || 0)) / zoom - buf
      const right = left + (w / zoom) + buf * 2
      const bottom = top + (h / zoom) + buf * 2
      const keepIds = new Set<string>(args.getPinnedNodeIds())

      const nodeMap = new Map<string, any>()
      for (const n of (args.nodes.value as any[])) nodeMap.set(String((n as any)?.id || ''), n)
      const resolveAbsolutePos = (n: any) => {
        let x = Number((n as any)?.position?.x || 0)
        let y = Number((n as any)?.position?.y || 0)
        let cur = n
        let guard = 0
        while (cur && (cur as any)?.parentNode && guard < 5) {
          const pid = String((cur as any)?.parentNode || '')
          const parent = nodeMap.get(pid)
          if (!parent) break
          x += Number((parent as any)?.position?.x || 0)
          y += Number((parent as any)?.position?.y || 0)
          cur = parent
          guard += 1
        }
        return { x, y }
      }
      const isInViewport = (n: any) => {
        const pos = resolveAbsolutePos(n)
        const x = Number(pos.x || 0)
        const y = Number(pos.y || 0)
        const { w: nw, h: nh } = getNodeSize(n)
        return x + nw >= left && x <= right && y + nh >= top && y <= bottom
      }
      let hasAnyInViewport = false
      visibilitySyncing.value = true
      for (const n of (args.nodes.value as any[])) {
        const id = String((n as any)?.id || '')
        const manuallyHidden = !!(n as any)?.data?.ui?.isHidden
        if (manuallyHidden) continue
        const inViewport = isInViewport(n)
        if (inViewport || keepIds.has(id) || !!(n as any)?.selected) {
          hasAnyInViewport = true
          break
        }
      }
      const hasNodes = (args.nodes.value || []).length > 0
      const nextHasNodes = hasNodes && hasAnyInViewport
      if (viewportHasNodes.value !== nextHasNodes) viewportHasNodes.value = nextHasNodes
      visibilitySyncing.value = false
    } catch {
      visibilitySyncing.value = false
    }
  }

  function scheduleVisibilityUpdate() {
    if (visibilityRaf.value !== null) return
    visibilityRaf.value = requestAnimationFrame(() => {
      visibilityRaf.value = null
      updateViewportVisibility()
    })
  }

  return {
    viewportHasNodes,
    visibilitySyncing,
    scheduleVisibilityUpdate,
    updateViewportVisibility,
  }
}
