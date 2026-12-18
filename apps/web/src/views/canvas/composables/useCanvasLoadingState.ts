import { ref, type Ref } from 'vue'
import type { Edge, Node } from '@vue-flow/core'

export function useCanvasLoadingState(args: {
  nodes: Ref<Node[]>
  edges: Ref<Edge[]>
  edgeIndex: { getEdgesForNode: (nodeId: string) => Edge[] }
}) {
  const nodeLoadingMap = ref<Record<string, boolean>>({})

  function normalizeEdgeRunningStyles() {
    const runningMap = nodeLoadingMap.value || {}
    let changed = false
    const nextEdges = (args.edges.value as any[]).map((e: any) => {
      const src = String((e as any).source || '')
      const tgt = String((e as any).target || '')
      const running = !!runningMap[src] || !!runningMap[tgt]
      const cls = String((e as any).class || '')
      const has = cls.split(' ').includes('edge-running')
      const next = running
        ? (has ? cls : (cls ? cls + ' edge-running' : 'edge-running'))
        : (has ? cls.replace(/\bedge-running\b/g, '').trim() : cls)
      const animated = running
      if (next !== cls || animated !== (e as any).animated) changed = true
      return { ...e, class: next, animated }
    }) as any
    if (changed) args.edges.value = nextEdges as any
  }

  function setEdgesRunningFor(nodeId: string, running: boolean) {
    const list = args.edgeIndex.getEdgesForNode(nodeId)
    const ids = new Set(list.map((e: any) => String((e as any).id || '')))
    args.edges.value = args.edges.value.map((e: any) => {
      const hit = ids.has(String((e as any).id || ''))
      if (!hit) return e
      const cls = String((e as any).class || '')
      const has = cls.split(' ').includes('edge-running')
      const next = running ? (has ? cls : (cls ? cls + ' edge-running' : 'edge-running')) : (has ? cls.replace(/\bedge-running\b/g, '').trim() : cls)
      return { ...e, class: next, animated: running }
    }) as any
  }

  function updateNodeLoadingState(id: string, running: boolean) {
    if (!id) return
    const prev = !!nodeLoadingMap.value[id]
    if (running) {
      if (prev) return
      nodeLoadingMap.value = { ...nodeLoadingMap.value, [id]: true }
      try { setEdgesRunningFor(id, true) } catch {}
      return
    }
    if (!prev && !(id in nodeLoadingMap.value)) return
    const next = { ...nodeLoadingMap.value }
    delete next[id]
    nodeLoadingMap.value = next
    try { setEdgesRunningFor(id, false) } catch {}
  }

  function removeNodeLoadingState(id: string) {
    if (!id) return
    if (!(id in nodeLoadingMap.value)) return
    const next = { ...nodeLoadingMap.value }
    delete next[id]
    nodeLoadingMap.value = next
    try { setEdgesRunningFor(id, false) } catch {}
  }

  function refreshNodeLoadingMap() {
    const next: Record<string, boolean> = {}
    for (const n of (args.nodes.value as any[])) {
      const id = String((n as any)?.id || '')
      if (!id) continue
      const running = !!(n as any)?.data?.isLoading
      if (running) next[id] = true
    }
    const prev = nodeLoadingMap.value
    const touched = new Set<string>([...Object.keys(prev), ...Object.keys(next)])
    for (const id of touched) {
      const prevVal = !!prev[id]
      const nextVal = !!next[id]
      if (prevVal !== nextVal) {
        try { setEdgesRunningFor(id, nextVal) } catch {}
      }
    }
    nodeLoadingMap.value = next
    normalizeEdgeRunningStyles()
  }

  function isNodeLoading(id: string | null | undefined) {
    return !!nodeLoadingMap.value[String(id || '')]
  }

  return {
    nodeLoadingMap,
    normalizeEdgeRunningStyles,
    setEdgesRunningFor,
    updateNodeLoadingState,
    removeNodeLoadingState,
    refreshNodeLoadingMap,
    isNodeLoading,
  }
}
