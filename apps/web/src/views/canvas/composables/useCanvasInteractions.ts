import { ref, type Ref } from 'vue'

export function useCanvasInteractions(deps: {
  releaseAllMyLocks: () => void
  graph: { clearEdgeSelected: () => void; removeEdgeById: (id: string) => void }
  llmActiveNodeId: Ref<string | null>
  llmPanelPos: Ref<any>
  imgActiveNodeId: Ref<string | null>
  imgPanelPos: Ref<any>
  videoActiveNodeId: Ref<string | null>
  videoPanelPos: Ref<any>
  musicActiveNodeId: Ref<string | null>
  musicPanelPos: Ref<any>
  menuVisible: Ref<boolean>
  nodeMenuVisible: Ref<boolean>
  noteColorMenuVisible: Ref<boolean>
  connectMenuVisible: Ref<boolean>
  connectMenuOpenedAt: Ref<number | null>
  connectingFrom: Ref<any>
  connectFromSnapshot: Ref<any>
  justReleasedForConnectAt: Ref<number | null>
  clearCanvasSelection?: () => void
  extraReset?: () => void
  pushHistory: () => void
  safeSendCanvasCollabEvent: (type: string, payload: any) => boolean
  getEdgeById?: (id: string) => any
  recordEdgeRemove?: (edge: any) => void
}) {
  const edgeDelete = ref<{ id: string; x: number; y: number } | null>(null)

  function resetPanelState() {
    try { deps.releaseAllMyLocks() } catch {}
    deps.graph.clearEdgeSelected()
    deps.llmActiveNodeId.value = null
    deps.llmPanelPos.value = null
    deps.imgActiveNodeId.value = null
    deps.imgPanelPos.value = null
    deps.videoActiveNodeId.value = null
    deps.videoPanelPos.value = null
    deps.musicActiveNodeId.value = null
    deps.musicPanelPos.value = null
    deps.menuVisible.value = false
    deps.nodeMenuVisible.value = false
    try { deps.extraReset?.() } catch {}
  }

  function onCanvasClick(e: MouseEvent) {
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) return
    if (deps.justReleasedForConnectAt.value && (Date.now() - deps.justReleasedForConnectAt.value) < 300) return
    if (deps.connectMenuVisible.value && deps.connectMenuOpenedAt.value && (Date.now() - deps.connectMenuOpenedAt.value) < 300) return
    const target = e.target as HTMLElement
    if (target.closest('.vue-flow__minimap')) return
    const edgeEl = target.closest('.vue-flow__edge') as HTMLElement | null
    if (edgeEl) {
      const id = String(edgeEl.getAttribute('data-id') || '')
      if (id) { edgeDelete.value = { id, x: e.clientX, y: e.clientY } }
      return
    }
    const nodeEl = target.closest('.vue-flow__node')
    if (nodeEl) return
    const delEl = target.closest('.edge-delete-pop')
    if (delEl) return
    const panelEl = target.closest('.canvas-bottom-panel')
    if (panelEl) return
    edgeDelete.value = null
    deps.noteColorMenuVisible.value = false
    resetPanelState()
    try { deps.clearCanvasSelection?.() } catch {}
    deps.connectMenuVisible.value = false
    deps.connectingFrom.value = null
    deps.connectMenuOpenedAt.value = null
    deps.connectFromSnapshot.value = null
  }

  function deleteEdgeViaPopover() {
    const id = String(edgeDelete.value?.id || '')
    if (!id) { edgeDelete.value = null; return }
    const edge = deps.getEdgeById?.(id)
    let sent = false
    try { sent = !!deps.safeSendCanvasCollabEvent('edge_remove', { id }) } catch {}
    if (!sent) return
    deps.graph.removeEdgeById(id)
    if (edge) {
      try { deps.recordEdgeRemove?.(edge) } catch {}
    }
    deps.pushHistory()
    edgeDelete.value = null
  }

  return { edgeDelete, resetPanelState, onCanvasClick, deleteEdgeViaPopover }
}
