type RefLike<T> = { value: T }

type PersistStatus = 'failed'

type CanvasPersistenceGuardOptions = {
  currentCanvasId: RefLike<string | null>
  nodes: RefLike<any[]>
  getCollabState?: () => { connected?: boolean; synced?: boolean; queuedCount?: number }
  updateNodeData: (id: string, patch: any, options?: any) => void
  safeSendCanvasCollabEvent: (type: string, payload: any) => boolean
  warn?: (message: string) => void
}

type CommitNodeUpdateOptions = {
  reason?: string
  applyLocal?: boolean
  warnOnFailure?: boolean
}

function nodeIdOf(node: any) {
  return String(node?.id || '').trim()
}

function clonePatchData(patch: any) {
  if (!patch || typeof patch !== 'object') return {}
  return patch.data && typeof patch.data === 'object' ? { ...patch.data } : {}
}

function findNode(nodes: RefLike<any[]>, id: string) {
  return (Array.isArray(nodes.value) ? nodes.value : []).find((node: any) => String(node?.id || '') === id)
}

function persistFailurePatch(reason: string) {
  return {
    _persistStatus: 'failed' as PersistStatus,
    _persistError: reason,
    _persistAt: Date.now(),
  }
}

function persistPendingPatch() {
  return {
    _persistStatus: 'pending' as any,
    _persistError: undefined,
    _persistAt: Date.now(),
  }
}

function persistClearPatch() {
  return {
    _persistStatus: undefined,
    _persistError: undefined,
    _persistAt: undefined,
  }
}

export function createCanvasPersistenceGuard(options: CanvasPersistenceGuardOptions) {
  function log(eventType: 'node_add' | 'node_update', accepted: boolean, id: string, reason: string) {
    try {
      const state = options.getCollabState?.() || {}
      console.warn(`[canvas-persist] ${eventType} ${accepted ? 'accepted' : 'failed'}`, {
        canvasId: String(options.currentCanvasId.value || ''),
        nodeId: id,
        eventType,
        reason,
        connected: !!state.connected,
        synced: !!state.synced,
        queuedCount: Number(state.queuedCount || 0),
      })
    } catch {}
  }

  function markFailed(id: string, reason: string, warnOnFailure = true) {
    if (!id) return
    options.updateNodeData(id, persistFailurePatch(reason) as any)
    if (warnOnFailure) {
      try { options.warn?.('结果未保存，刷新可能丢失') } catch {}
    }
  }

  function clearFailure(id: string) {
    if (!id) return
    options.updateNodeData(id, persistClearPatch() as any)
  }

  function markPending(id: string) {
    if (!id) return
    options.updateNodeData(id, persistPendingPatch() as any)
  }

  function commitNodeAdd(node: any): boolean {
    const id = nodeIdOf(node)
    if (!id) return false
    const accepted = !!options.safeSendCanvasCollabEvent('node_add', { id, node })
    log('node_add', accepted, id, accepted ? 'node-add' : 'node_add rejected')
    if (accepted) markPending(id)
    else markFailed(id, 'node_add rejected')
    return accepted
  }

  function commitNodeUpdate(idInput: string, patch: any, commitOptions: CommitNodeUpdateOptions = {}): boolean {
    const id = String(idInput || '').trim()
    if (!id) return false
    if (commitOptions.applyLocal !== false) {
      const data = clonePatchData(patch)
      if (Object.keys(data).length) options.updateNodeData(id, data as any)
    }
    const reason = String(commitOptions.reason || 'node_update')
    const accepted = !!options.safeSendCanvasCollabEvent('node_update', { id, patch })
    log('node_update', accepted, id, accepted ? reason : `${reason} rejected`)
    if (accepted) clearFailure(id)
    else markFailed(id, `${reason} rejected`, commitOptions.warnOnFailure !== false)
    return accepted
  }

  function retryPersistNode(idInput: string): boolean {
    const id = String(idInput || '').trim()
    if (!id) return false
    const node = findNode(options.nodes, id)
    if (!node) return false
    return commitNodeAdd(node)
  }

  function markNodeObserved(idInput: string) {
    const id = String(idInput || '').trim()
    if (!id) return
    clearFailure(id)
  }

  function listFailed() {
    return (Array.isArray(options.nodes.value) ? options.nodes.value : []).filter((node: any) => String(node?.data?._persistStatus || '') === 'failed')
  }

  function dumpLocalVsDoc() {
    return {
      canvasId: String(options.currentCanvasId.value || ''),
      nodes: Array.isArray(options.nodes.value) ? options.nodes.value.map((node: any) => ({
        id: String(node?.id || ''),
        type: String(node?.type || ''),
        persistStatus: node?.data?._persistStatus,
        content: node?.data?.content,
      })) : [],
      collab: options.getCollabState?.() || {},
    }
  }

  return {
    commitNodeAdd,
    commitNodeUpdate,
    retryPersistNode,
    markNodeObserved,
    listFailed,
    dumpLocalVsDoc,
  }
}
