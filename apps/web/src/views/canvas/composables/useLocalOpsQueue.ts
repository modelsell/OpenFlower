import { ref } from 'vue'

type QueueItem = { ts: number; expiresAt: number; canvasId: string; type: string; payload: any }

const queueTtlMs = 5 * 60 * 1000
const maxQueueItems = 300
const destructiveTypes = new Set(['node_remove', 'edge_remove', 'canvas_clear', 'snapshot_restore'])

function keyOf(canvasId: string) { return `canvas_ops_${canvasId}` }
function isExpired(item: QueueItem, now = Date.now()) { return Number(item?.expiresAt || 0) <= now }
function isAllowedQueueType(type: string) { return !destructiveTypes.has(String(type || '')) }
function isDurableQueueItem(type: string, payload: any) {
  if (String(type || '') === 'node_add') return true
  return String(type || '') === 'node_update' && !!payload?.durable
}
function normalizeItem(raw: any, fallbackCanvasId: string, now = Date.now()): QueueItem | null {
  const type = String(raw?.type || '')
  if (!type || !isAllowedQueueType(type)) return null
  if (!isDurableQueueItem(type, raw?.payload)) return null
  const canvasId = String(raw?.canvasId || fallbackCanvasId || '')
  if (!canvasId) return null
  const ts = Number(raw?.ts || now)
  const expiresAt = Number(raw?.expiresAt || (ts + queueTtlMs))
  const item = { ts, expiresAt, canvasId, type, payload: raw?.payload }
  if (isExpired(item, now)) return null
  return item
}

function readAll(canvasId: string): QueueItem[] {
  try {
    const raw = localStorage.getItem(keyOf(canvasId)) || '[]'
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return []
    return arr.map((it) => normalizeItem(it, canvasId)).filter(Boolean).slice(-maxQueueItems) as QueueItem[]
  } catch { return [] }
}

function writeAll(canvasId: string, items: QueueItem[]) {
  try { localStorage.setItem(keyOf(canvasId), JSON.stringify(items.slice(-maxQueueItems))) } catch {}
}

export function useLocalOpsQueue(canvasIdRef: { value: string | null }) {
  const pending = ref<QueueItem[]>([])
  function init() {
    const cid = String(canvasIdRef.value || '')
    pending.value = cid ? readAll(cid) : []
    if (cid) writeAll(cid, pending.value)
  }
  function enqueue(type: string, payload: any) {
    const cid = String(canvasIdRef.value || '')
    if (!cid || !isAllowedQueueType(type)) return false
    if (!isDurableQueueItem(type, payload)) return false
    const ts = Date.now()
    const item: QueueItem = { ts, expiresAt: ts + queueTtlMs, canvasId: cid, type, payload }
    const nodeMoveId = String(type || '') === 'node_move' ? String(payload?.id || '').trim() : ''
    const retained = nodeMoveId
      ? pending.value.filter((it) => !(String(it?.canvasId || cid) === cid && String(it?.type || '') === 'node_move' && String(it?.payload?.id || '').trim() === nodeMoveId))
      : pending.value
    pending.value = [...retained, item].slice(-maxQueueItems)
    writeAll(cid, pending.value)
    return true
  }
  function drain(apply: (it: QueueItem) => void) {
    const cid = String(canvasIdRef.value || '')
    if (!cid || !pending.value.length) return
    const items = pending.value
      .map((it) => normalizeItem(it, cid))
      .filter((it): it is QueueItem => !!it && String(it.canvasId || cid) === cid)
    for (const it of items) { try { apply(it) } catch {} }
    pending.value = pending.value.filter((it) => String(it?.canvasId || cid) !== cid)
    writeAll(cid, pending.value)
  }
  function clear() { const cid = String(canvasIdRef.value || '') ; if (!cid) return ; pending.value = [] ; writeAll(cid, pending.value) }
  return { pending, init, enqueue, drain, clear }
}
