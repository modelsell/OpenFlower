import type { Ref } from 'vue'
import type { Edge, Node } from '@vue-flow/core'
import { buildResizeStylePatch, isResizeCommit, isResizeInProgress, mergeDimensionStyle } from './utils/nodeResize'

const recentInvalidDimensionChanges: Array<Record<string, any>> = []

function isInvalidDimensionChange(change: any) {
  if (!change || change.type !== 'dimensions' || typeof change.dimensions === 'undefined') return false
  const width = Number(change.dimensions?.width ?? 0)
  const height = Number(change.dimensions?.height ?? 0)
  return !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0
}

function recordInvalidDimensionChange(change: any, node: any) {
  try {
    recentInvalidDimensionChanges.push({
      at: new Date().toISOString(),
      id: String(change?.id || ''),
      change: {
        type: change?.type,
        dimensions: change?.dimensions,
        resizing: change?.resizing,
        updateStyle: change?.updateStyle,
      },
      nodeDimensions: node?.dimensions,
      nodeStyle: node?.style,
      nodeType: node?.type,
    })
    if (recentInvalidDimensionChanges.length > 50) recentInvalidDimensionChanges.splice(0, recentInvalidDimensionChanges.length - 50)
    ;(globalThis as any).__canvasDimensionDebug = {
      recentInvalidDimensionChanges,
    }
    if (typeof window !== 'undefined') {
      console.warn('[canvas-dimensions] ignored invalid dimensions change', recentInvalidDimensionChanges[recentInvalidDimensionChanges.length - 1])
    }
  } catch {}
}

export function useCanvasGraph(args: {
  nodes: Ref<Node[]>
  edges: Ref<Edge[]>
  sanitizeNodes: (nodes: any[]) => any[]
  sanitizeEdges: (edges: any[], nodeIds: Set<string>) => any[]
  idsEqual: (a: any[], b: any[]) => boolean
  edgeIndex: { rebuildEdgeIndex: () => void; getEdgesForNode?: (nodeId: string) => Edge[] }
  loadingState: { refreshNodeLoadingMap: () => void }
  onAfterApply?: () => void
  changeHandlers?: {
    applyNodeChanges?: (changes: any[]) => void
    applyEdgeChanges?: (changes: any[]) => void
    findNode?: (id: string) => any
    onNodeMove?: (id: string, x: number, y: number) => void
    onEdgeRemove?: (id: string) => void
    onEdgeAdd?: (edge: any) => void
    updateNodeLoadingState?: (id: string, running: boolean) => void
    removeNodeLoadingState?: (id: string) => void
    refreshNodeLoadingMap?: () => void
    rebuildEdgeIndex?: () => void
    addEdgeIndex?: (edge: any) => void
    removeEdgeIndex?: (id: string) => void
    sanitizeAllNodesEdges?: () => void
    pushHistory?: () => void
    afterEdgesChange?: () => void
    recoverIgnoredNodeRemove?: (ids: string[]) => void
    onNodeResizeFrame?: (id: string, stylePatch: Record<string, string> | null) => void
    onNodeResizeCommit?: (id: string, stylePatch: Record<string, string>) => void
  }
  changePipeline?: {
    shouldHandleNodesChange?: (changes: any[]) => boolean
    shouldHandleEdgesChange?: (changes: any[]) => boolean
    filterNodesChanges?: (changes: any[]) => any[]
    filterEdgesChanges?: (changes: any[]) => any[]
  }
}) {
  let sanitizing = false

  function sanitizeAllNodesEdges(skip = false) {
    if (skip) return
    if (sanitizing) return
    sanitizing = true
    try {
      const cleanedNodes = args.sanitizeNodes(args.nodes.value as any[])
      const nodeIds = new Set<string>(cleanedNodes.map((n: any) => String((n as any).id || '')))
      const cleanedEdges = args.sanitizeEdges(args.edges.value as any[], nodeIds)
      const nodesChanged = !args.idsEqual(args.nodes.value as any[], cleanedNodes)
      const edgesChanged = !args.idsEqual(args.edges.value as any[], cleanedEdges)
      if (!nodesChanged && !edgesChanged) return
      if (nodesChanged) args.nodes.value = cleanedNodes as any
      if (edgesChanged) args.edges.value = cleanedEdges as any
      args.edgeIndex.rebuildEdgeIndex()
      args.loadingState.refreshNodeLoadingMap()
    } finally {
      sanitizing = false
    }
  }

  function applyNodesAndEdges(nextNodes: any[], nextEdges: any[], sanitize = true) {
    const rawNodes = Array.isArray(nextNodes) ? nextNodes : []
    const rawEdges = Array.isArray(nextEdges) ? nextEdges : []
    const cleanedNodes = sanitize ? args.sanitizeNodes(rawNodes) : rawNodes
    const nodeIds = new Set<string>(cleanedNodes.map((n: any) => String((n as any).id || '')))
    const cleanedEdges = sanitize ? args.sanitizeEdges(rawEdges, nodeIds) : rawEdges
    args.nodes.value = cleanedNodes as any
    args.edges.value = cleanedEdges as any
    args.edgeIndex.rebuildEdgeIndex()
    args.loadingState.refreshNodeLoadingMap()
    if (args.onAfterApply) args.onAfterApply()
  }

  function clearEdgeSelected() {
    args.edges.value = (args.edges.value as any[]).map((e: any) => {
      const cls = String((e as any).class || '')
      const next = cls.replace(/\bedge-selected\b/g, '').trim()
      const hasRun = next.split(' ').includes('edge-running')
      return { ...e, class: next, animated: hasRun }
    }) as any
  }

  function setEdgesSelectedFor(nodeId: string, selected: boolean) {
    let list = (args.edgeIndex as any)?.getEdgesForNode?.(nodeId) || []
    if (!list.length) {
      list = (args.edges.value as any[]).filter((e: any) => String((e as any).source || '') === String(nodeId) || String((e as any).target || '') === String(nodeId))
    }
    const ids = new Set(list.map((e: any) => String((e as any).id || '')))
    args.edges.value = args.edges.value.map((e: any) => {
      const hit = ids.has(String((e as any).id || ''))
      if (!hit) return e
      const cls = String((e as any).class || '')
      const hasSel = cls.split(' ').includes('edge-selected')
      const hasRun = cls.split(' ').includes('edge-running')
      const next = selected ? (hasSel ? cls : (cls ? cls + ' edge-selected' : 'edge-selected')) : (hasSel ? cls.replace(/\bedge-selected\b/g, '').trim() : cls)
      return { ...e, class: next, animated: hasRun }
    }) as any
  }

  function rebuildGraphState() {
    args.edgeIndex.rebuildEdgeIndex()
    args.loadingState.refreshNodeLoadingMap()
  }

  function addNodes(list: Node[]) {
    const arr = Array.isArray(list) ? list : []
    if (!arr.length) return
    // Auto-assign zIndex so new nodes appear at the top of the layer panel.
    // Nodes from Yjs already have their zIndex set; only assign for nodes without one.
    const existingZs = (args.nodes.value as any[]).map((n: any) => Number(n.style?.zIndex ?? n.zIndex ?? 0))
    let nextZ = existingZs.length > 0 ? Math.max(...existingZs) + 1 : 2
    const processed = arr.map((n: any) => {
      const hasZ = (n.style?.zIndex !== undefined && n.style?.zIndex !== null) || (n.zIndex !== undefined && n.zIndex !== null)
      if (hasZ) return n
      const z = nextZ++
      return { ...n, zIndex: z, style: { ...(n.style || {}), zIndex: z } }
    })
    args.nodes.value = [...args.nodes.value, ...processed] as any
  }

  function addEdges(list: Edge[]) {
    const existingEdgeIds = new Set((args.edges.value as any[]).map((e: any) => String((e as any)?.id || '')).filter(Boolean))
    const arr = (Array.isArray(list) ? list : []).filter((e: any) => {
      const id = String((e as any)?.id || '').trim()
      if (!id || existingEdgeIds.has(id)) return false
      existingEdgeIds.add(id)
      return true
    })
    if (!arr.length) return
    args.edges.value = [...args.edges.value, ...arr] as any
    for (const e of arr) {
      try { args.changeHandlers?.addEdgeIndex?.(e as any) } catch { }
    }
  }

  function setNodes(list: Node[]) {
    const arr = Array.isArray(list) ? list : []
    args.nodes.value = arr as any
  }

  function setEdges(list: Edge[]) {
    const arr = Array.isArray(list) ? list : []
    args.edges.value = arr as any
  }

  function removeEdgeById(id: string) {
    const target = String(id || '')
    if (!target) return
    args.edges.value = (args.edges.value as any[]).filter((e: any) => String((e as any).id || '') !== target) as any
    try { args.changeHandlers?.removeEdgeIndex?.(target) } catch { }
    try { args.changeHandlers?.afterEdgesChange?.() } catch { }
  }

  function removeNodesByIds(ids: string[]) {
    const list = (Array.isArray(ids) ? ids : []).map((x) => String(x || '')).filter(Boolean)
    if (!list.length) return
    for (const id of list) {
      try { args.changeHandlers?.removeNodeLoadingState?.(id) } catch { }
    }
    args.nodes.value = (args.nodes.value as any[]).filter((n: any) => !list.includes(String((n as any)?.id || ''))) as any
    args.edges.value = (args.edges.value as any[]).filter((e: any) => !list.includes(String((e as any)?.source || '')) && !list.includes(String((e as any)?.target || ''))) as any
    args.edgeIndex.rebuildEdgeIndex()
    args.loadingState.refreshNodeLoadingMap()
  }

  function handleNodesChange(changes: any[]) {
    const handlers = args.changeHandlers
    if (!handlers) return
    if (sanitizing) return
    const arr = Array.isArray(changes) ? changes : []
    const filtered = args.changePipeline?.filterNodesChanges?.(arr) || arr
    if (!filtered.length) return
    if (args.changePipeline?.shouldHandleNodesChange && !args.changePipeline.shouldHandleNodesChange(filtered)) return
    const removeChanges = filtered.filter((c: any) => c?.type === 'remove')
    if (removeChanges.length) {
      try {
        if (import.meta.env?.DEV) {
          console.warn('[canvas] ignored generic node remove changes', removeChanges.map((c: any) => String(c?.id || '')).filter(Boolean))
        }
      } catch { }
      try {
        handlers.recoverIgnoredNodeRemove?.(removeChanges.map((c: any) => String(c?.id || '')).filter(Boolean))
      } catch { }
    }
    const nextArr = filtered.filter((c: any) => c?.type !== 'remove')
    if (!nextArr.length) return
    const resizeFrameIds = new Set<string>()
    const resizeFramePatches: Array<{ id: string; stylePatch: Record<string, string> }> = []
    const resizePatches: Array<{ id: string; stylePatch: Record<string, string> }> = []
    const shouldRecord = nextArr.some((c: any) => c?.type === 'add' || c?.type === 'remove')
    const touched = new Set<string>()
    let hasReset = false
    for (const c of nextArr) {
      const id = String((c as any)?.id || '')
      if ((c as any)?.type === 'position' && id) {
        const pos = (c as any)?.position
        if (pos) {
          const px = Number(pos?.x || 0)
          const py = Number(pos?.y || 0)
          handlers.onNodeMove?.(id, px, py)
        }
      } else if ((c as any)?.type === 'add' && id) {
        touched.add(id)
      } else if ((c as any)?.type === 'update' && id) {
        touched.add(id)
      } else if ((c as any)?.type === 'dimensions' && id) {
        const stylePatch = buildResizeStylePatch(c as any)
        if (isResizeCommit(c as any)) {
          if (stylePatch) {
            resizePatches.push({ id, stylePatch })
            touched.add(id)
          }
        } else if (isResizeInProgress(c as any)) {
          if (stylePatch) {
            resizeFramePatches.push({ id, stylePatch })
          }
          resizeFrameIds.add(id)
        }
      } else if ((c as any)?.type === 'reset') {
        hasReset = true
      }
    }
    const applyArr = nextArr.filter((change: any) => {
      if (!isInvalidDimensionChange(change)) return true
      const id = String(change?.id || '')
      const node = id ? (args.nodes.value as any[]).find((item: any) => String((item as any)?.id || '') === id) : null
      recordInvalidDimensionChange(change, node)
      return false
    })
    try { if (applyArr.length) handlers.applyNodeChanges?.(applyArr) } catch { }
    if (resizeFramePatches.length) {
      const latestFramePatch = new Map<string, Record<string, string>>()
      for (const item of resizeFramePatches) latestFramePatch.set(item.id, item.stylePatch)
      let changed = false
      const nextNodes = (args.nodes.value as any[]).map((node: any) => {
        const id = String((node as any)?.id || '')
        const stylePatch = latestFramePatch.get(id)
        if (!stylePatch) return node
        const nextStyle = mergeDimensionStyle((node as any)?.style, stylePatch)
        if (JSON.stringify(nextStyle || {}) === JSON.stringify(((node as any)?.style || {}))) return node
        changed = true
        return { ...(node as any), style: nextStyle } as any
      })
      if (changed) args.nodes.value = nextNodes as any
    }
    if (resizeFrameIds.size) {
      for (const id of resizeFrameIds) {
        const framePatch = resizeFramePatches.find((item) => item.id === id)?.stylePatch || null
        try { handlers.onNodeResizeFrame?.(id, framePatch) } catch { }
      }
    }
    if (resizePatches.length) {
      const nextNodes = [...(args.nodes.value as any[])]
      const committed: Array<{ id: string; stylePatch: Record<string, string> }> = []
      let changed = false
      for (const item of resizePatches) {
        const idx = nextNodes.findIndex((n: any) => String((n as any)?.id || '') === item.id)
        if (idx < 0) continue
        const prev = nextNodes[idx] as any
        const nextStyle = mergeDimensionStyle((prev as any)?.style, item.stylePatch)
        if (JSON.stringify(nextStyle || {}) !== JSON.stringify(((prev as any)?.style || {}))) {
          nextNodes[idx] = { ...(prev as any), style: nextStyle } as any
          changed = true
        }
        committed.push({ id: item.id, stylePatch: item.stylePatch })
      }
      if (changed) args.nodes.value = nextNodes as any
      for (const item of committed) {
        try { handlers.onNodeResizeCommit?.(item.id, item.stylePatch) } catch { }
      }
      if (committed.length) {
        try { handlers.pushHistory?.() } catch { }
      }
    }
    if (hasReset) {
      handlers.refreshNodeLoadingMap?.()
      handlers.rebuildEdgeIndex?.()
    } else if (touched.size) {
      for (const id of touched) {
        const node = handlers.findNode ? handlers.findNode(id) : null
        if (node) handlers.updateNodeLoadingState?.(id, !!node?.data?.isLoading)
      }
    }
    if (shouldRecord) handlers.sanitizeAllNodesEdges?.()
    if (shouldRecord) handlers.pushHistory?.()
  }

  function handleEdgesChange(changes: any[]) {
    const handlers = args.changeHandlers
    if (!handlers) return
    if (sanitizing) return
    const arr = Array.isArray(changes) ? changes : []
    const filtered = args.changePipeline?.filterEdgesChanges?.(arr) || arr
    if (!filtered.length) return
    if (args.changePipeline?.shouldHandleEdgesChange && !args.changePipeline.shouldHandleEdgesChange(filtered)) return
    const nextArr = filtered
    const removed = nextArr.some((c: any) => c?.type === 'remove')
    const added = nextArr.some((c: any) => c?.type === 'add')
    for (const c of nextArr) {
      const id = String((c as any)?.id || '')
      if ((c as any)?.type === 'remove' && id) {
        handlers.onEdgeRemove?.(id)
        handlers.removeEdgeIndex?.(id)
      } else if ((c as any)?.type === 'add' && id) {
        try {
          const item = (c as any)?.item || (args.edges.value as any[]).find((e: any) => String((e as any).id || '') === id)
          if (item) handlers.addEdgeIndex?.(item as any)
        } catch { }
      }
    }
    try { handlers.applyEdgeChanges?.(nextArr) } catch { }
    if (removed) handlers.sanitizeAllNodesEdges?.()
    if (!removed && !added) return
    handlers.afterEdgesChange?.()
  }

  return {
    sanitizeAllNodesEdges,
    applyNodesAndEdges,
    clearEdgeSelected,
    setEdgesSelectedFor,
    rebuildGraphState,
    addNodes,
    addEdges,
    setNodes,
    setEdges,
    removeEdgeById,
    removeNodesByIds,
    handleNodesChange,
    handleEdgesChange,
  }
}
