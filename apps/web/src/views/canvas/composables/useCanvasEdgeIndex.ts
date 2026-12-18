import { ref, type Ref } from 'vue'
import type { Edge } from '@vue-flow/core'

export function useCanvasEdgeIndex(edges: Ref<Edge[]>) {
  const edgesBySource = ref<Record<string, Edge[]>>({})
  const edgesByTarget = ref<Record<string, Edge[]>>({})

  function addEdgeIndex(e: Edge) {
    const id = String((e as any)?.id || '')
    const s = String((e as any)?.source || '')
    const t = String((e as any)?.target || '')
    if (s) {
      const arr = edgesBySource.value[s] || []
      if (!arr.some((x: any) => String((x as any)?.id || '') === id)) edgesBySource.value[s] = [...arr, e]
    }
    if (t) {
      const arr = edgesByTarget.value[t] || []
      if (!arr.some((x: any) => String((x as any)?.id || '') === id)) edgesByTarget.value[t] = [...arr, e]
    }
  }

  function removeEdgeIndex(id: string) {
    const m1 = edgesBySource.value
    for (const k in m1) {
      m1[k] = (m1[k] || []).filter((x: any) => String((x as any)?.id || '') !== id)
    }
    const m2 = edgesByTarget.value
    for (const k in m2) {
      m2[k] = (m2[k] || []).filter((x: any) => String((x as any)?.id || '') !== id)
    }
  }

  function rebuildEdgeIndex() {
    edgesBySource.value = {}
    edgesByTarget.value = {}
    for (const e of (edges.value as any[])) addEdgeIndex(e as any)
  }

  function getEdgesForNode(nodeId: string) {
    return [...(edgesBySource.value[nodeId] || []), ...(edgesByTarget.value[nodeId] || [])]
  }

  return {
    edgesBySource,
    edgesByTarget,
    addEdgeIndex,
    removeEdgeIndex,
    rebuildEdgeIndex,
    getEdgesForNode,
  }
}
