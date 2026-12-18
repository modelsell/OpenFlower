<script setup lang="ts">
import { computed } from 'vue'

type CountPair = { nodes?: number | null; edges?: number | null }
type Stage = { status?: string; error?: string } | string | null | undefined
type EdgeDiagnostics = {
  total?: number
  uniqueIds?: number
  uniquePairs?: number
  duplicateIds?: string[]
  duplicatePairs?: string[]
}
type StageRow = { label: string; stage: Stage; status: string }

const props = defineProps<{
  state: {
    canvasId?: string
    connected?: boolean
    synced?: boolean
    ui?: CountPair
    localYjs?: CountPair
    uiEdgeDiagnostics?: EdgeDiagnostics
    serverObserved?: CountPair & { at?: number | null }
    snapshot?: CountPair & { at?: number | null; saveStages?: Record<string, Stage> | null }
    pendingNodeIds?: string[]
    failedNodeIds?: string[]
    quarantine?: any
    recentEvents?: Array<Record<string, any>>
  }
}>()

function countText(value?: CountPair | null) {
  const nodes = value?.nodes
  const edges = value?.edges
  return `${nodes ?? '-'} / ${edges ?? '-'}`
}

function countOf(list?: any[] | null) {
  return Array.isArray(list) ? list.length : 0
}

function shortList(list?: string[] | null) {
  const arr = Array.isArray(list) ? list.filter(Boolean) : []
  if (!arr.length) return '0'
  const head = arr.slice(0, 3).join(', ')
  return arr.length > 3 ? `${arr.length}: ${head}...` : `${arr.length}: ${head}`
}

function ageText(ts?: number | null) {
  if (!ts) return '-'
  const sec = Math.max(0, Math.round((Date.now() - Number(ts || 0)) / 1000))
  if (sec < 60) return `${sec}s ago`
  return `${Math.round(sec / 60)}m ago`
}

function stageStatus(stage: Stage) {
  if (!stage) return '-'
  if (typeof stage === 'string') return stage
  return String(stage.status || '-')
}

function statusClass(status: string) {
  if (status === 'ok') return 'ok'
  if (status === 'failed') return 'bad'
  if (status === 'pending') return 'warn'
  return ''
}

const stages = computed<StageRow[]>(() => {
  const raw = props.state?.snapshot?.saveStages || {}
  return [
    ['Redis snapshot', raw.redisSnapshot],
    ['Redis meta', raw.redisMeta],
    ['MySQL snapshot', raw.mysqlSnapshot],
    ['Canvas content', raw.mysqlCanvasContent],
  ].map(([label, stage]) => ({ label: String(label), stage: stage as Stage, status: stageStatus(stage as Stage) }))
})

const lastEvent = computed(() => {
  const list = props.state?.recentEvents || []
  return list.length ? list[list.length - 1] : null
})
</script>

<template>
  <div class="canvas-sync-debug-panel">
    <div class="debug-title">
      <span>Canvas Sync</span>
      <span class="debug-pill" :class="{ ok: props.state.connected && props.state.synced, bad: !props.state.connected }">
        {{ props.state.connected ? (props.state.synced ? 'synced' : 'connecting') : 'offline' }}
      </span>
    </div>

    <div class="debug-grid">
      <span>UI</span>
      <strong>{{ countText(props.state.ui) }}</strong>
      <span>UI unique ids</span>
      <strong>{{ props.state.uiEdgeDiagnostics?.uniqueIds ?? '-' }} / {{ props.state.uiEdgeDiagnostics?.total ?? '-' }}</strong>
      <span>UI unique pairs</span>
      <strong>{{ props.state.uiEdgeDiagnostics?.uniquePairs ?? '-' }} / {{ props.state.uiEdgeDiagnostics?.total ?? '-' }}</strong>
      <span>Dup edge ids</span>
      <strong :class="{ warn: countOf(props.state.uiEdgeDiagnostics?.duplicateIds) > 0 }">{{ shortList(props.state.uiEdgeDiagnostics?.duplicateIds) }}</strong>
      <span>Dup pairs</span>
      <strong :class="{ warn: countOf(props.state.uiEdgeDiagnostics?.duplicatePairs) > 0 }">{{ shortList(props.state.uiEdgeDiagnostics?.duplicatePairs) }}</strong>
      <span>Local Yjs</span>
      <strong>{{ countText(props.state.localYjs) }}</strong>
      <span>Server observed</span>
      <strong>{{ countText(props.state.serverObserved) }} · {{ ageText(props.state.serverObserved?.at) }}</strong>
      <span>Snapshot</span>
      <strong>{{ countText(props.state.snapshot) }} · {{ ageText(props.state.snapshot?.at) }}</strong>
      <span>Pending</span>
      <strong :class="{ warn: (props.state.pendingNodeIds || []).length > 0 }">{{ (props.state.pendingNodeIds || []).length }}</strong>
      <span>Failed</span>
      <strong :class="{ bad: (props.state.failedNodeIds || []).length > 0 }">{{ (props.state.failedNodeIds || []).length }}</strong>
      <span>Quarantine</span>
      <strong :class="{ bad: !!props.state.quarantine }">{{ props.state.quarantine ? props.state.quarantine.reason || 'yes' : 'no' }}</strong>
    </div>

    <div class="debug-stages">
      <div v-for="item in stages" :key="item.label" class="debug-stage">
        <span>{{ item.label }}</span>
        <strong :class="statusClass(item.status)">{{ item.status }}</strong>
      </div>
    </div>

    <div v-if="lastEvent" class="debug-last">
      Last: {{ lastEvent.eventType || lastEvent.type || 'event' }}
    </div>
  </div>
</template>

<style scoped>
.canvas-sync-debug-panel {
  position: fixed;
  right: 16px;
  bottom: 156px;
  z-index: 2100;
  width: 320px;
  border: 1px solid rgba(148, 163, 184, 0.42);
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.88);
  color: #e5e7eb;
  font-size: 12px;
  line-height: 1.4;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.24);
  backdrop-filter: blur(14px);
  pointer-events: none;
}

.debug-title,
.debug-stage,
.debug-grid {
  display: grid;
  gap: 6px;
}

.debug-title {
  grid-template-columns: 1fr auto;
  align-items: center;
  padding: 10px 12px 8px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.26);
  font-weight: 700;
}

.debug-pill {
  border-radius: 999px;
  padding: 2px 7px;
  background: rgba(148, 163, 184, 0.2);
  font-size: 11px;
  font-weight: 600;
}

.debug-grid {
  grid-template-columns: 118px 1fr;
  padding: 10px 12px;
}

.debug-grid span,
.debug-stage span,
.debug-last {
  color: #94a3b8;
}

.debug-grid strong,
.debug-stage strong {
  min-width: 0;
  overflow-wrap: anywhere;
  font-weight: 650;
  color: #f8fafc;
}

.debug-stages {
  border-top: 1px solid rgba(148, 163, 184, 0.2);
  padding: 8px 12px 10px;
}

.debug-stage {
  grid-template-columns: 1fr auto;
  align-items: center;
  margin-top: 4px;
}

.debug-last {
  border-top: 1px solid rgba(148, 163, 184, 0.2);
  padding: 8px 12px 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ok {
  color: #86efac !important;
}

.warn {
  color: #fde68a !important;
}

.bad {
  color: #fca5a5 !important;
}
</style>
