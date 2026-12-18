import { ref, shallowRef } from 'vue'
import * as Y from 'yjs'
import { HocuspocusProvider } from '@hocuspocus/provider'
import { WebsocketProvider } from 'y-websocket'
import { inferCanvasNodeType, isValidCanvasNodeType, sanitizeNodePayload, sanitizeNodes, sanitizeEdges } from './utils/sanitize'
import { useLocalOpsQueue } from './useLocalOpsQueue'
import { findTemporaryCanvasUrlInCollabPayload } from './utils/canvasAuthorityUrl'

type CollabEventType =
  | 'node_add'
  | 'node_remove'
  | 'node_move'
  | 'node_update'
  | 'edge_add'
  | 'edge_remove'
  | 'canvas_clear'
  | 'snapshot_restore'
  | 'lock_acquire'
  | 'lock_release'
  | 'cursor'

type DestructiveCollabEvent = 'node_remove' | 'edge_remove' | 'canvas_clear' | 'snapshot_restore'

function isDestructiveCollabEvent(type: string): type is DestructiveCollabEvent {
  return type === 'node_remove' || type === 'edge_remove' || type === 'canvas_clear' || type === 'snapshot_restore'
}

function isStructuralCollabEvent(type: string) {
  return type === 'node_add'
    || type === 'node_remove'
    || type === 'edge_add'
    || type === 'edge_remove'
    || type === 'canvas_clear'
    || type === 'snapshot_restore'
}

function legacyIndexedDbNamesForCanvas(canvasId: string) {
  const cid = String(canvasId || '').trim()
  return cid ? [cid, `yjs-${cid}`, `y-indexeddb-${cid}`] : []
}

function cleanupLegacyIndexedDbForCanvas(canvasId: string) {
  try {
    const api = (globalThis as any)?.indexedDB
    if (!api?.deleteDatabase) return
    for (const name of legacyIndexedDbNamesForCanvas(canvasId)) {
      try {
        const req = api.deleteDatabase(name)
        req?.addEventListener?.('error', () => {
          try { if ((import.meta as any).env?.DEV) console.warn('[canvas-collab] legacy indexeddb cleanup failed', { canvasId, name }) } catch { }
        })
      } catch { }
    }
  } catch { }
}

function destructiveIntentIds(type: DestructiveCollabEvent, payload: any) {
  if (Array.isArray(payload?.ids)) return payload.ids.map((id: any) => String(id || '').trim()).filter(Boolean)
  if (type === 'node_remove' || type === 'edge_remove') {
    const id = String(payload?.id || '').trim()
    return id ? [id] : []
  }
  return []
}

function appendDestructiveIntent(doc: Y.Doc, type: DestructiveCollabEvent, payload: any, clientId: string) {
  try {
    const meta = doc.getMap<any>('meta')
    const prev = meta.get('recentDestructiveIntents')
    const intents = Array.isArray(prev) ? prev.slice(-199) : []
    intents.push({
      type,
      ids: destructiveIntentIds(type, payload),
      clientId: String(clientId || ''),
      opId: String(payload?.opId || ''),
      ts: Date.now(),
    })
    meta.set('recentDestructiveIntents', intents.slice(-200))
  } catch { }
}

function appendCanvasOpMeta(doc: Y.Doc, type: CollabEventType, payload: any, clientId: string) {
  try {
    const opId = String(payload?.opId || '').trim()
    if (!opId) return
    const meta = doc.getMap<any>('meta')
    const prev = meta.get('recentCanvasOps')
    const ops = Array.isArray(prev) ? prev.slice(-199) : []
    const ids = Array.isArray(payload?.ids)
      ? payload.ids.map((id: any) => String(id || '').trim()).filter(Boolean)
      : [payload?.id || payload?.node?.id].map((id: any) => String(id || '').trim()).filter(Boolean)
    ops.push({
      type,
      ids,
      clientId: String(clientId || ''),
      opId,
      ts: Date.now(),
    })
    meta.set('recentCanvasOps', ops.slice(-200))
  } catch { }
}

function readStoredToken() {
  try {
    const raw = (globalThis as any)?.window?.localStorage?.getItem?.('SECRET_TOKEN')
    if (!raw) return ''
    const parsed = JSON.parse(String(raw))
    if (parsed && typeof parsed === 'object' && 'data' in parsed) return String(parsed.data || '')
    return String(raw || '')
  } catch {
    try { return String((globalThis as any)?.window?.localStorage?.getItem?.('SECRET_TOKEN') || '') } catch { return '' }
  }
}

function deepMerge(target: any, source: any): any {
  if (typeof target !== 'object' || target === null || typeof source !== 'object' || source === null) {
    return source === undefined ? target : source
  }
  if (Array.isArray(target) || Array.isArray(source)) {
    return source === undefined ? target : source
  }
  const result = { ...target }
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key], source[key])
    } else {
      result[key] = source[key]
    }
  }
  return result
}

export function buildNodeUpdateValueForCollab(args: {
  id: string
  prev?: any
  localNode?: any
  patch?: any
  recentLocalMove?: { x: number; y: number } | null
}) {
  const nid = String(args.id || '').trim()
  if (!nid) return null
  const patch = args.patch || {}
  const prev = args.prev && typeof args.prev === 'object' ? args.prev : null
  const localNode = args.localNode && typeof args.localNode === 'object' ? args.localNode : null
  const base = prev && isValidCanvasNodeType((prev as any).type)
    ? prev
    : (localNode && isValidCanvasNodeType((localNode as any).type) ? localNode : null)
  if (!base) return null

  const next: any = { ...sanitizeNodePayload({ id: nid, ...(base as any) }) }
  if (patch?.position) next.position = patch.position
  if (patch?.style) next.style = { ...((next as any).style || {}), ...patch.style }
  if (patch?.data) next.data = deepMerge((next as any).data || {}, patch.data)
  if (args.recentLocalMove) next.position = args.recentLocalMove
  if ('parentNode' in patch) {
    if (patch.parentNode === null || patch.parentNode === undefined || patch.parentNode === '') delete next.parentNode
    else next.parentNode = patch.parentNode
  }
  if ('extent' in patch) {
    if (patch.extent === null || patch.extent === undefined || patch.extent === '') delete next.extent
    else next.extent = patch.extent
  }
  if ('expandParent' in patch) {
    if (patch.expandParent === null || patch.expandParent === undefined) delete next.expandParent
    else next.expandParent = patch.expandParent
  }
  return next
}


export function useYjsCollab(args: { currentCanvasId: { value: string | null }; clientId: { value: string }; project: (p: { x: number; y: number }) => { x: number; y: number }; updateNodeInternals: (ids: string[]) => void; nodes: any; edges: any; shareActive: { value: boolean }; editingDisabled: { value: boolean }; lastPoint: { value: { x: number; y: number } | null }; viewer?: { username?: string; avatar?: string }; onEvent?: (evt: any) => void; graph?: { applyNodesAndEdges: (nodes: any[], edges: any[], sanitize?: boolean) => void; addNodes: (nodes: any[]) => void; addEdges: (edges: any[]) => void; removeNodesByIds: (ids: string[]) => void; removeEdgeById: (id: string) => void } }) {
  const remoteCursors = ref<Record<string, { x: number; y: number; color: string; user?: { username?: string; avatar?: string } }>>({})
  const nodeLocks = ref<Record<string, string>>({})
  const collabViewers = ref<any[]>([])
  const synced = ref(false)
  const connected = ref(false)
  const providerRef = shallowRef<any>(null)
  const docRef = shallowRef<Y.Doc | null>(null)
  const opsQueue = useLocalOpsQueue(args.currentCanvasId)
  let cursorTimer: any = null
  let moveTimer: any = null
  let syncWatchdogTimer: any = null
  let syncRetryCount = 0
  let connectionSeq = 0
  let lastAcceptedLocalDestructiveAt = 0
  const moveBuffer: Record<string, { x: number; y: number }> = {}
  const recentLocalMoves: Record<string, { x: number; y: number; until: number }> = {}
  const localMoveGuardMs = 1500
  const localDestructiveSyncGraceMs = 15000

  function uidColor(uid: string) { const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6']; let sum = 0; for (let i = 0; i < uid.length; i++) sum += uid.charCodeAt(i); return colors[sum % colors.length] }
  function toHpcUrl() {
    const apiBase = String((import.meta as any).env?.VITE_GLOB_API_URL || `${window.location.origin}/api`)
    const u = new URL(apiBase, window.location.href)
    const proto = u.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = u.host
    const target = new URL(`${proto}//${host}/api/canvas/yjs`)
    return target.toString()
  }

  function mapToArray(m: Y.Map<any>) { const arr: any[] = []; m.forEach((v: any, k: string) => { arr.push({ id: k, ...(v || {}) }) }); return arr }
  function getRenderableNodeIdSet(m: Y.Map<any>) {
    const ids = new Set<string>()
    m.forEach((v: any, k: string) => {
      if (k && isValidCanvasNodeType(inferCanvasNodeType({ id: k, ...(v as any) }))) ids.add(String(k))
    })
    return ids
  }
  function rememberLocalMove(id: string, x: number, y: number) {
    if (!id) return
    recentLocalMoves[id] = { x: Number(x || 0), y: Number(y || 0), until: Date.now() + localMoveGuardMs }
  }
  function getRecentLocalMove(id: string) {
    const item = recentLocalMoves[String(id || '')]
    if (!item) return null
    if (Date.now() > item.until) {
      delete recentLocalMoves[String(id || '')]
      return null
    }
    return { x: Number(item.x || 0), y: Number(item.y || 0) }
  }
  function preferRecentLocalPosition(node: any) {
    const id = String(node?.id || '')
    const pos = getRecentLocalMove(id)
    return pos ? { ...(node || {}), position: pos } : node
  }
  function flushMoveBuffer(doc: Y.Doc, yNodes: Y.Map<any>) {
    const entries = Object.entries(moveBuffer)
    if (!entries.length) return
    doc.transact(() => {
      for (const [id, pos] of entries) {
        const prev = yNodes.get(id) || {}
        const nextPosition = { x: Number(pos.x || 0), y: Number(pos.y || 0) }
        const next = { ...prev, position: nextPosition }
        yNodes.set(id, next)
      }
    }, 'canvas')
    for (const k of Object.keys(moveBuffer)) delete moveBuffer[k]
    moveTimer = null
  }

  const applyNodes = (nextNodes: any[], sanitize = false) => {
    if (args.graph) return args.graph.applyNodesAndEdges(nextNodes, args.edges.value as any[], sanitize)
    args.nodes.value = nextNodes
  }
  const applyEdges = (nextEdges: any[], sanitize = false) => {
    if (args.graph) return args.graph.applyNodesAndEdges(args.nodes.value as any[], nextEdges, sanitize)
    args.edges.value = nextEdges
  }
  const addNodes = (list: any[]) => {
    if (args.graph) return args.graph.addNodes(list)
    args.nodes.value = [...args.nodes.value, ...list]
  }
  const addEdges = (list: any[]) => {
    if (args.graph) return args.graph.addEdges(list)
    args.edges.value = [...args.edges.value, ...list]
  }
  const removeNodesByIds = (ids: string[]) => {
    if (args.graph) return args.graph.removeNodesByIds(ids)
    args.nodes.value = (args.nodes.value as any[]).filter((n: any) => !ids.includes(String(n?.id || '')))
    args.edges.value = (args.edges.value as any[]).filter((e: any) => !ids.includes(String(e?.source || '')) && !ids.includes(String(e?.target || '')))
  }
  const removeEdgeById = (id: string) => {
    if (args.graph) return args.graph.removeEdgeById(id)
    args.edges.value = (args.edges.value as any[]).filter((e: any) => String(e?.id || '') !== String(id))
  }
  function fixMissingParents(nodesArr: any[], nodeIds: Set<string>) {
    let changed = false
    const next = (nodesArr || []).map((n: any) => {
      const parentId = String((n as any)?.parentNode || '').trim()
      if (parentId && (!nodeIds.has(parentId) || parentId === String((n as any)?.id || ''))) {
        const clone = { ...(n as any) }
        delete clone.parentNode
        delete clone.extent
        delete clone.expandParent
        changed = true
        return clone
      }
      return n
    })
    return { nodes: changed ? next : nodesArr, changed }
  }
  function filterEdgesByNodes(edgesArr: any[], nodeIds: Set<string>) {
    let changed = false
    const next = (edgesArr || []).filter((e: any) => {
      const s = String((e as any)?.source || '').trim()
      const t = String((e as any)?.target || '').trim()
      if (!s || !t) { changed = true; return false }
      if (!nodeIds.has(s) || !nodeIds.has(t)) { changed = true; return false }
      return true
    })
    return { edges: changed ? next : edgesArr, changed }
  }
  function rebuildEdgesFromDoc(yNodes: Y.Map<any>, yEdges: Y.Map<any>) {
    const rawEdges = mapToArray(yEdges)
    const nodeIds = getRenderableNodeIdSet(yNodes)
    const cleanedEdges = sanitizeEdges(rawEdges, nodeIds)
    applyEdges(cleanedEdges, false)
  }
  function clearSyncWatchdog() {
    try {
      if (syncWatchdogTimer) clearTimeout(syncWatchdogTimer)
    } catch { }
    syncWatchdogTimer = null
  }
  function markSynced() {
    synced.value = true
    connected.value = true
    syncRetryCount = 0
    clearSyncWatchdog()
  }
  function markAcceptedLocalDestructiveMutation() {
    lastAcceptedLocalDestructiveAt = Date.now()
  }
  function drainQueuedOps(reason: string) {
    try {
      opsQueue.init()
      opsQueue.drain((it: any) => {
        safeSend(it.type, it.payload)
      })
    } catch { }
  }
  function scheduleSyncWatchdog(room: string) {
    clearSyncWatchdog()
    syncWatchdogTimer = setTimeout(() => {
      try {
        if (synced.value || !providerRef.value || args.currentCanvasId.value !== room) return
        const nodeCount = Array.isArray(args.nodes.value) ? args.nodes.value.length : 0
        const edgeCount = Array.isArray(args.edges.value) ? args.edges.value.length : 0
        if (nodeCount > 0 || edgeCount > 0) {
          markSynced()
          drainQueuedOps('sync-watchdog-local-state')
          return
        }
        if (connected.value && Date.now() - lastAcceptedLocalDestructiveAt <= localDestructiveSyncGraceMs) {
          markSynced()
          drainQueuedOps('sync-watchdog-local-destructive-empty')
          return
        }
        const retry = syncRetryCount + 1
        syncRetryCount = retry
        try {
          console.warn('[canvas-collab] sync timeout', {
            canvasId: room,
            retry,
            connected: !!connected.value,
            nodeCount,
            edgeCount,
          })
        } catch { }
        // 永不静默放弃：即使超过软上限，也继续 close + 重新 open 自恢复，
        // 否则 connected=true / synced=false 会永久卡住，粘贴等结构性操作被无限拦截。
        // 软上限只用于放大退避间隔，避免在远端长期不可达时空转打爆 server。
        const backoffMs = retry > 2 ? Math.min(250 * retry, 2000) : 250
        close()
        setTimeout(() => {
          try {
            if (args.currentCanvasId.value === room) open()
          } catch { }
        }, backoffMs)
      } catch { }
    }, 5000)
  }

  async function open() {
    if (!args.currentCanvasId.value || providerRef.value) return
    const doc = new Y.Doc()
    const room = String(args.currentCanvasId.value)
    const openSeq = ++connectionSeq
    cleanupLegacyIndexedDbForCanvas(room)
    const wsUrl = toHpcUrl()
    const yNodes = doc.getMap<any>('nodes')
    const yEdges = doc.getMap<any>('edges')
    const yLocks = doc.getMap<any>('locks')
    const impl = String((import.meta as any).env?.VITE_CANVAS_WS_PROVIDER || '').toLowerCase()
    const provider = impl === 'yws'
      ? new WebsocketProvider(wsUrl, room, doc, { params: { clientId: args.clientId.value } as any })
      : new HocuspocusProvider({ url: wsUrl, name: room, document: doc, token: () => readStoredToken(), parameters: { clientId: args.clientId.value } as any })
      ; (provider as any).awareness?.setLocalState?.({ user: { username: args.viewer?.username, avatar: args.viewer?.avatar }, cursor: null, cid: args.clientId.value })
    providerRef.value = provider
    docRef.value = doc
    synced.value = false
    scheduleSyncWatchdog(room)
    const applyDocSnapshot = () => {
      const nArr = sanitizeNodes(mapToArray(yNodes)).map(preferRecentLocalPosition)
      const nodeIds = new Set<string>(nArr.map((x: any) => String(x.id || '')))
      const rawFixed = fixMissingParents(nArr, nodeIds).nodes
      // 净化：将 isLoading 脏状态转为 _pendingResume 标记，避免初次渲染出现假加载遮罩
      const fixed = rawFixed.map((n: any) => {
        if (n?.data?.isLoading) {
          return { ...n, data: { ...n.data, isLoading: false, _pendingResume: true } }
        }
        return n
      })
      const eArr = sanitizeEdges(mapToArray(yEdges), nodeIds)
      applyNodes(fixed, false)
      applyEdges(eArr, false)
      try { args.updateNodeInternals(fixed.map((x: any) => String(x.id || ''))) } catch { }
      const m: Record<string, string> = {}
      yLocks.forEach((v: any, k: string) => { if (v) m[String(k)] = String(v) })
      nodeLocks.value = m
    }
    const finishInitialSync = (reason: string) => {
      if (synced.value || args.currentCanvasId.value !== room) return
      markSynced()
      try { applyDocSnapshot() } catch { }
      drainQueuedOps(reason)
    }
    try {
      (provider as any).once?.('synced', () => {
        finishInitialSync('provider-synced')
      })
    } catch { }
    try {
      (provider as any).on?.('sync', (ok: boolean) => {
        if (!ok) return
        finishInitialSync('provider-sync')
      })
    } catch { }
    attachObservers(doc, provider, yNodes, yEdges, yLocks, room, openSeq, finishInitialSync)
  }

  function attachObservers(
    doc: Y.Doc,
    provider: any,
    yNodes: Y.Map<any>,
    yEdges: Y.Map<any>,
    yLocks: Y.Map<any>,
    room: string,
    openSeq: number,
    finishInitialSync: (reason: string) => void,
  ) {
    const rebuildNodes = () => {
      const arr = sanitizeNodes(mapToArray(yNodes)).map(preferRecentLocalPosition)
      const nodeIds = new Set<string>(arr.map((x: any) => String(x.id || '')))
      const fixed = fixMissingParents(arr, nodeIds).nodes
      applyNodes(fixed, false)
      try { args.updateNodeInternals(fixed.map((x: any) => String(x.id || ''))) } catch { }
    }
    const rebuildEdges = () => rebuildEdgesFromDoc(yNodes, yEdges)
    yNodes.observe((event: any) => {
      // Skip observer for local changes — local state is already updated before Yjs write.
      // All local doc.transact() calls use 'canvas' as origin (see safeSend).
      // This prevents replacing nodes.value with plain objects, which destroys VueFlow reactive proxies.
      if (event.transaction.origin === 'canvas') return
      try {
        const keyMap: Map<string, any> = (event?.keys || new Map())
        const bulk = (keyMap.size || 0) > 20 || (keyMap.size || 0) === yNodes.size
        if (bulk) { rebuildNodes(); rebuildEdges(); return }
        let nodeStructureChanged = false
        keyMap.forEach((info: any, key: string) => {
          const action = String(info?.action || '')
          if (action === 'add') {
            const v = yNodes.get(key)
            if (!v) return
            const exists = (args.nodes.value as any[]).some((n: any) => String(n.id || '') === key)
            if (!exists) {
              const nextNode = sanitizeNodes([{ id: key, ...(v as any) }])[0]
              if (!nextNode) return
              const nodeIds = getRenderableNodeIdSet(yNodes)
              const fixed = fixMissingParents([nextNode], nodeIds).nodes[0] || nextNode
              addNodes([fixed])
              try { args.updateNodeInternals([key]) } catch { }
              nodeStructureChanged = true
            }
          } else if (action === 'update') {
            const v = yNodes.get(key) || {}
            const idx = (args.nodes.value as any[]).findIndex((n: any) => String(n.id || '') === key)
            if (idx >= 0) {
              const base = (args.nodes.value as any[])[idx]
              const target = { ...base }
              try {
                const prevPos = (base as any).position
                const localMove = getRecentLocalMove(key)
                const nextPos = localMove || ((v as any).position ?? prevPos)
                const prevStyle = (base as any).style
                const nextStyle = ((v as any).style ?? prevStyle)
                const posChanged = !!nextPos && (!!prevPos ? (Number(nextPos.x || 0) !== Number(prevPos.x || 0) || Number(nextPos.y || 0) !== Number(prevPos.y || 0)) : true)
                const styleChanged = JSON.stringify(nextStyle || {}) !== JSON.stringify(prevStyle || {})
                  ; (target as any).position = Array.isArray(nextPos) ? { x: Number((nextPos as any)[0] || 0), y: Number((nextPos as any)[1] || 0) } : { x: Number((nextPos as any)?.x || 0), y: Number((nextPos as any)?.y || 0) }
                  ; (target as any).style = sanitizeNodePayload({ style: nextStyle })?.style || nextStyle
                // FIX Z-INDEX RACE CONDITION: Sync style.zIndex to root zIndex to prevent local VueFlow override
                if ((target as any).style?.zIndex !== undefined && (target as any).style?.zIndex !== null) {
                  ; (target as any).zIndex = Number((target as any).style.zIndex)
                }
                ; (target as any).data = deepMerge((base as any).data || {}, (v as any).data || {})
                if ((target as any).data?.ui?.isHidden !== undefined) {
                  ; (target as any).hidden = !!(target as any).data.ui.isHidden
                }
                if ('parentNode' in (v as any)) {
                  ; (target as any).parentNode = (v as any).parentNode
                  if (!(target as any).parentNode) delete (target as any).parentNode
                }
                if ('extent' in (v as any)) {
                  ; (target as any).extent = (v as any).extent
                  if (!(target as any).extent) delete (target as any).extent
                }
                if ('expandParent' in (v as any)) {
                  ; (target as any).expandParent = (v as any).expandParent
                  if ((target as any).expandParent === undefined) delete (target as any).expandParent
                }
                const nextNodes = [...(args.nodes.value as any[])]
                nextNodes[idx] = target
                applyNodes(nextNodes, false)
                if (posChanged || styleChanged) args.updateNodeInternals([key])
              } catch {
                const nextNodes = [...(args.nodes.value as any[])]
                const nextNode = sanitizeNodes([{ id: key, ...(v as any) }])[0]
                if (!nextNode) return
                nextNodes[idx] = nextNode
                applyNodes(nextNodes, false)
                try { args.updateNodeInternals([key]) } catch { }
              }
            } else {
              const nextNode = sanitizeNodes([{ id: key, ...(v as any) }])[0]
              if (!nextNode) return
              addNodes([nextNode])
              try { args.updateNodeInternals([key]) } catch { }
            }
          } else if (action === 'delete') {
            removeNodesByIds([String(key)])
            nodeStructureChanged = true
          }
        })
        const nodeIds = getRenderableNodeIdSet(yNodes)
        const parentFix = fixMissingParents(args.nodes.value as any[], nodeIds)
        if (parentFix.changed) applyNodes(parentFix.nodes as any, false)
        if (nodeStructureChanged) rebuildEdges()
      } catch { rebuildNodes() }
    })
    yEdges.observe((event: any) => {
      try {
        const keyMap: Map<string, any> = (event?.keys || new Map())
        const bulk = (keyMap.size || 0) > 20 || (keyMap.size || 0) === yEdges.size
        if (bulk) { rebuildEdges(); return }
        const nodeIds = getRenderableNodeIdSet(yNodes)
        keyMap.forEach((info: any, key: string) => {
          const action = String(info?.action || '')
          if (action === 'add') {
            const v = yEdges.get(key)
            if (!v) return
            const s = String((v as any)?.source || '').trim()
            const t = String((v as any)?.target || '').trim()
            if (!s || !t || !nodeIds.has(s) || !nodeIds.has(t)) return
            const exists = (args.edges.value as any[]).some((e: any) => String(e.id || '') === key)
            if (!exists) { addEdges([{ id: key, ...(v as any) }]) }
          } else if (action === 'update') {
            const v = yEdges.get(key) || {}
            const s = String((v as any)?.source || '').trim()
            const t = String((v as any)?.target || '').trim()
            if (!s || !t || !nodeIds.has(s) || !nodeIds.has(t)) {
              removeEdgeById(String(key))
              return
            }
            const idx = (args.edges.value as any[]).findIndex((e: any) => String(e.id || '') === key)
            if (idx >= 0) {
              const nextEdges = [...(args.edges.value as any[])]
              nextEdges[idx] = { id: key, ...(v as any) }
              applyEdges(nextEdges, false)
            } else {
              addEdges([{ id: key, ...(v as any) }])
            }
          } else if (action === 'delete') {
            removeEdgeById(String(key))
          }
        })
        const edgeFix = filterEdgesByNodes(args.edges.value as any[], nodeIds)
        if (edgeFix.changed) applyEdges(edgeFix.edges as any, false)
      } catch { rebuildEdges() }
    })
    const rebuildLocks = () => { const m: Record<string, string> = {}; yLocks.forEach((v: any, k: string) => { if (v) m[String(k)] = String(v) }); nodeLocks.value = m }
    yLocks.observe(() => rebuildLocks())
    try { rebuildNodes(); rebuildEdges(); rebuildLocks() } catch { }
    ; (provider as any).awareness?.on?.('update', () => {
      const cursors: Record<string, any> = {}
      const viewersMap: Record<string, any> = {}
        ; (provider.awareness as any).getStates?.().forEach((s: any, clientId: number) => {
          const id = String(s?.cid || clientId)
          const user = s?.user
          const cur = s?.cursor
          if (id !== String(args.clientId.value)) {
            if (cur && typeof cur.x === 'number' && typeof cur.y === 'number') cursors[id] = { x: Number(cur.x || 0), y: Number(cur.y || 0), color: uidColor(id), user }
          }
          viewersMap[id] = { id, username: user?.username, avatar: user?.avatar }
        })
      const selfId = String(args.clientId.value)
      if (!viewersMap[selfId]) {
        viewersMap[selfId] = { id: selfId, username: args.viewer?.username, avatar: args.viewer?.avatar }
      }
      remoteCursors.value = cursors
      collabViewers.value = Object.values(viewersMap)
    })
      ; (provider as any).on?.('status', (ev: any) => {
      const st = String(ev.status || '')
        if (st === 'connected') {
          connected.value = true
          setTimeout(() => {
            try {
              if (connected.value && !synced.value && connectionSeq === openSeq && args.currentCanvasId.value === room) {
                finishInitialSync('provider-connected-fallback')
              }
            } catch { }
          }, 750)
        }
        if (st === 'disconnected') { connected.value = false }
      })
    try {
      ; (provider as any).on?.('stateless', (ev: any) => {
        try {
          const raw = typeof ev?.payload === 'string' ? ev.payload : String(ev?.payload || '')
          if (!raw) return
          const parsed = JSON.parse(raw)
          args.onEvent?.(parsed)
        } catch { }
      })
    } catch { }
  }



  function close() {
    clearSyncWatchdog()
    try { if (moveTimer) { clearTimeout(moveTimer); moveTimer = null } } catch { }
    for (const k of Object.keys(moveBuffer)) delete moveBuffer[k]
    for (const k of Object.keys(recentLocalMoves)) delete recentLocalMoves[k]
    try { (providerRef.value as any)?.destroy?.() } catch { }
    providerRef.value = null
    docRef.value = null
    connectionSeq += 1
    // 复位重试计数：每次重新 open 都从 0 计 retry，避免跨连接累积
    // 导致首轮 watchdog 就触发退避放大（看起来像"刚连上就放弃"）。
    syncRetryCount = 0
    synced.value = false
    connected.value = false
  }

  function isLockedByOther(id: string) { const owner = nodeLocks.value[id]; return !!(owner && owner !== args.clientId.value) }
  function acquireLock(id: string) { if (!docRef.value || !args.currentCanvasId.value) return; if (isLockedByOther(id)) return; nodeLocks.value[id] = args.clientId.value; const yLocks = docRef.value.getMap<any>('locks'); yLocks.set(String(id), args.clientId.value) }
  function releaseLock(id: string) { if (!docRef.value || !args.currentCanvasId.value) return; if (nodeLocks.value[id] !== args.clientId.value) return; try { delete nodeLocks.value[id] } catch { }; const yLocks = docRef.value.getMap<any>('locks'); yLocks.delete(String(id)) }

  function applyNodeMove(doc: Y.Doc, yNodes: Y.Map<any>, payload: any): boolean {
    const nid = String(payload?.id || '')
    const x = Number(payload?.x || 0)
    const y = Number(payload?.y || 0)
    if (!nid) return false
    rememberLocalMove(nid, x, y)
    moveBuffer[nid] = { x, y }
    try { if (moveTimer) { clearTimeout(moveTimer); moveTimer = null } } catch { }
    if (payload?.immediate) {
      flushMoveBuffer(doc, yNodes)
      return true
    }
    moveTimer = setTimeout(() => flushMoveBuffer(doc, yNodes), 60)
    return true
  }

  function safeSend(type: CollabEventType, payload: any): boolean {
    if (!args.currentCanvasId.value) return false
    if (type === 'cursor') {
      const x = Number(payload?.x || 0); const y = Number(payload?.y || 0); const user = payload?.user
      try { providerRef.value?.awareness?.setLocalStateField?.('cursor', { x, y, user }); return true } catch { return false }
    }
    if (!docRef.value) return false
    const doc = docRef.value
    const yNodes = doc.getMap<any>('nodes')
    const yEdges = doc.getMap<any>('edges')
    if (type === 'node_update') {
      const nid = String(payload?.id || '')
      const prev: any = nid ? yNodes.get(nid) : null
      const localNode = nid ? (args.nodes.value as any[]).find((n: any) => String(n?.id || '') === nid) : null
      const nodeType = payload?.nodeType || payload?.patch?.type || prev?.type || localNode?.type
      const hit = findTemporaryCanvasUrlInCollabPayload(type, { ...payload, nodeType })
      if (hit) {
        try {
          console.warn('[canvas-collab] rejected temporary media url', {
            canvasId: String(args.currentCanvasId.value || ''),
            type,
            id: nid,
            path: hit.path,
          })
        } catch { }
        return false
      }
    } else if (type === 'node_add') {
      const hit = findTemporaryCanvasUrlInCollabPayload(type, payload)
      if (hit) {
        try {
          console.warn('[canvas-collab] rejected temporary media url', {
            canvasId: String(args.currentCanvasId.value || ''),
            type,
            id: String(payload?.id || payload?.node?.id || ''),
            path: hit.path,
          })
        } catch { }
        return false
      }
    }
    const isDestructive = isDestructiveCollabEvent(type)
    const getNodeRemoveIds = () => {
      const ids: string[] = Array.isArray(payload?.ids)
        ? payload.ids.map((id: any) => String(id || '').trim()).filter(Boolean)
        : [String(payload?.id || '').trim()].filter(Boolean)
      return Array.from(new Set<string>(ids))
    }
    const removeNodesFromDoc = (ids: string[]) => {
      if (!ids.length || !ids.every((id) => yNodes.has(id))) return false
      const idSet = new Set(ids)
      doc.transact(() => {
        appendDestructiveIntent(doc, 'node_remove', { ...payload, ids }, args.clientId.value)
        for (const id of ids) yNodes.delete(id)
        yEdges.forEach((e: any, k: string) => {
          const s = String((e as any)?.source || '')
          const t = String((e as any)?.target || '')
          if (idSet.has(s) || idSet.has(t)) yEdges.delete(k)
        })
      }, 'canvas')
      markAcceptedLocalDestructiveMutation()
      return true
    }
    if (!connected.value || !synced.value) {
      if (isStructuralCollabEvent(type)) return false
      if (connected.value && type === 'node_move') {
        const nid = String(payload?.id || '')
        if (nid && yNodes.has(nid)) return applyNodeMove(doc, yNodes, payload)
      }
      if (isDestructive) {
        try {
          if ((import.meta as any).env?.DEV) console.warn('[canvas-collab] dropped destructive event before sync', {
            canvasId: String(args.currentCanvasId.value || ''),
            type,
          })
        } catch { }
        return false
      }
      try {
        const queued = !!opsQueue.enqueue(type, payload)
        return queued
      } catch { return false }
    }
    // 协作握手：仅在本地仍为空且未完成同步时暂缓，避免覆盖远端最新
    try {
      const connectedButNotSynced = !!providerRef.value && !synced.value
      const locallyEmpty = Array.isArray(args.nodes.value) && (args.nodes.value.length === 0) && Array.isArray(args.edges.value) && (args.edges.value.length === 0)
      if (connectedButNotSynced && locallyEmpty) return false
    } catch { }
    if (type === 'node_add') {
      const nid = String(payload?.id || '')
      const node = payload?.node
      if (nid && node) { doc.transact(() => { appendCanvasOpMeta(doc, type, payload, args.clientId.value); yNodes.set(nid, sanitizeNodePayload(node)) }, 'canvas') }
    }
    else if (type === 'node_remove') {
      if (!removeNodesFromDoc(getNodeRemoveIds())) return false
    }
    else if (type === 'node_move') {
      return applyNodeMove(doc, yNodes, payload)
    }
    else if (type === 'node_update') {
      const nid = String(payload?.id || '')
      const patch = payload?.patch || {}
      if (nid) {
        doc.transact(() => {
          const prev: any = yNodes.get(nid)
          const localNode = (args.nodes.value as any[]).find((n: any) => String(n?.id || '') === nid)
          const next = buildNodeUpdateValueForCollab({ id: nid, prev, localNode, patch, recentLocalMove: getRecentLocalMove(nid) })
          if (!next) {
            // 检查是否是主动删除的节点：如果在 recentDestructiveIntents 中有记录，静默跳过
            try {
              const meta = doc.getMap<any>('meta')
              const intents = meta.get('recentDestructiveIntents')
              const isDeleted = Array.isArray(intents) && intents.some((intent: any) =>
                Array.isArray(intent?.ids) && intent.ids.includes(nid)
              )
              if (!isDeleted) {
                console.warn('[canvas-collab] skipped node_update without complete node', {
                  canvasId: String(args.currentCanvasId.value || ''),
                  id: nid,
                  hasPrev: !!prev,
                  hasLocalNode: !!localNode,
                  patchKeys: Object.keys(patch || {}),
                })
              }
            } catch {
              // 读取 intents 失败时降级为原来的 warn
              console.warn('[canvas-collab] skipped node_update without complete node', {
                canvasId: String(args.currentCanvasId.value || ''),
                id: nid,
                hasPrev: !!prev,
                hasLocalNode: !!localNode,
                patchKeys: Object.keys(patch || {}),
              })
            }
            return
          }
          yNodes.set(nid, next)
        }, 'canvas')
      }
    }
    else if (type === 'edge_add') {
      const edge = payload?.edge
      const eid = String(edge?.id || '')
      if (eid && edge) { const exists = !!yEdges.get(eid); if (!exists) { doc.transact(() => { yEdges.set(eid, { ...edge }) }, 'canvas') } }
    }
    else if (type === 'edge_remove') {
      const eid = String(payload?.id || '')
      if (!eid || !yEdges.has(eid)) return false
      doc.transact(() => { appendDestructiveIntent(doc, type, payload, args.clientId.value); yEdges.delete(eid) }, 'canvas')
      markAcceptedLocalDestructiveMutation()
    }
    else if (type === 'canvas_clear') {
      doc.transact(() => { appendDestructiveIntent(doc, type, payload, args.clientId.value); yNodes.clear(); yEdges.clear() }, 'canvas')
      markAcceptedLocalDestructiveMutation()
    }
    else if (type === 'lock_acquire') { const nid = String(payload?.id || ''); if (nid) acquireLock(nid) }
    else if (type === 'lock_release') { const nid = String(payload?.id || ''); if (nid) releaseLock(nid) }
    return true
  }

  function scheduleSendCursor() {
    if (!args.currentCanvasId.value) return
    try { if (cursorTimer) { clearTimeout(cursorTimer); cursorTimer = null } } catch { }
    cursorTimer = setTimeout(() => {
      const pt = args.lastPoint.value
      if (!pt) return
      const flow = args.project({ x: pt.x, y: pt.y })
      const user = { username: args.viewer?.username, avatar: args.viewer?.avatar }
      try { providerRef.value?.awareness?.setLocalStateField?.('cursor', { x: flow.x, y: flow.y, user }) } catch { }
    }, 60)
  }



  function restoreFromSnapshot(base64State: string) {
    if (!docRef.value || !connected.value || !synced.value) return false
    const doc = docRef.value

    try {
      // Decode base64 to Uint8Array
      const binary = atob(base64State)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }

      // Load state into a temporary doc to extract data
      const tempDoc = new Y.Doc()
      Y.applyUpdate(tempDoc, bytes)

      const tempNodes = tempDoc.getMap('nodes')
      const tempEdges = tempDoc.getMap('edges')

      const nodesData: any[] = []
      const edgesData: any[] = []

      tempNodes.forEach((v: any, k: string) => { nodesData.push({ id: k, ...v }) })
      tempEdges.forEach((v: any, k: string) => { edgesData.push({ id: k, ...v }) })

      // Apply to live doc as a transaction
      doc.transact(() => {
        const yNodes = doc.getMap<any>('nodes')
        const yEdges = doc.getMap<any>('edges')

        appendDestructiveIntent(doc, 'snapshot_restore', {}, args.clientId.value)
        yNodes.clear()
        yEdges.clear()

        nodesData.forEach(n => {
          const { id, ...rest } = n
          yNodes.set(id, rest)
        })

        edgesData.forEach(e => {
          const { id, ...rest } = e
          yEdges.set(id, rest)
        })
      }, 'canvas')
      return true
    } catch (e) {
      console.error('Failed to restore snapshot:', e)
      return false
    }
  }

  return { remoteCursors, nodeLocks, collabViewers, safeSend, open, close, acquireLock, releaseLock, isLockedByOther, scheduleSendCursor, getDoc: () => docRef.value, synced, connected, restoreFromSnapshot }

}
