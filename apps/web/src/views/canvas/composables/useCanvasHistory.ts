import { ref, type Ref } from 'vue'
import type { Edge, Node } from '@vue-flow/core'

type Snapshot = { nodes: Node[]; edges: Edge[]; ts: number }

type HistoryDeps = {
  nodes: Ref<Node[]>
  edges: Ref<Edge[]>
  applyNodesAndEdges: (nodes: any[], edges: any[], sanitize?: boolean) => void
  cloneNodesForPersist: (list: any[]) => any[]
}

export function useCanvasHistory(deps: HistoryDeps) {
  const historyPast: Ref<Snapshot[]> = ref([])
  const historyFuture: Ref<Snapshot[]> = ref([])
  const applyingHistory = ref(false)
  const lastSnapshotHash = ref('')

  function takeSnapshot(): Snapshot {
    return {
      nodes: deps.cloneNodesForPersist(deps.nodes.value as any[]),
      edges: JSON.parse(JSON.stringify(deps.edges.value)),
      ts: Date.now(),
    }
  }

  function pushHistory() {
    if (applyingHistory.value) return
    const snap = takeSnapshot()
    const hash = JSON.stringify(snap)
    if (hash === lastSnapshotHash.value) return
    historyPast.value.push(snap)
    historyFuture.value = []
    lastSnapshotHash.value = hash
  }

  function resetHistory(snapshot?: Snapshot) {
    const snap = snapshot || takeSnapshot()
    historyPast.value = [snap]
    historyFuture.value = []
    lastSnapshotHash.value = JSON.stringify(snap)
  }

  function pushInitialSnapshot() {
    const snap = takeSnapshot()
    historyPast.value.push(snap)
    lastSnapshotHash.value = JSON.stringify(snap)
  }

  function undo() {
    if (!historyPast.value.length) return
    applyingHistory.value = true
    historyFuture.value.push(takeSnapshot())
    const prev = historyPast.value.pop() as Snapshot
    deps.applyNodesAndEdges(prev.nodes, prev.edges, true)
    applyingHistory.value = false
  }

  function redo() {
    if (!historyFuture.value.length) return
    applyingHistory.value = true
    historyPast.value.push(takeSnapshot())
    const next = historyFuture.value.pop() as Snapshot
    deps.applyNodesAndEdges(next.nodes, next.edges, true)
    applyingHistory.value = false
  }

  function applyHistoryAt(index: number) {
    const snap = historyPast.value[index]
    if (!snap) return
    applyingHistory.value = true
    historyFuture.value.push(takeSnapshot())
    deps.applyNodesAndEdges(JSON.parse(JSON.stringify(snap.nodes)), JSON.parse(JSON.stringify(snap.edges)), true)
    applyingHistory.value = false
  }

  return {
    historyPast,
    historyFuture,
    applyingHistory,
    lastSnapshotHash,
    takeSnapshot,
    pushHistory,
    resetHistory,
    pushInitialSnapshot,
    undo,
    redo,
    applyHistoryAt,
  }
}
