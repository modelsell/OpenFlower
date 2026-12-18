const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const canvasApi = fs.readFileSync(path.join(__dirname, '../../api/canvasProject.ts'), 'utf8')
const collab = fs.readFileSync(path.join(__dirname, 'composables/useYjsCollab.ts'), 'utf8')
const view = fs.readFileSync(path.join(__dirname, 'index.vue'), 'utf8')
const gateway = fs.readFileSync(path.join(__dirname, '../../../../api/src/modules/canvas/hocuspocus.gateway.ts'), 'utf8')
const controller = fs.readFileSync(path.join(__dirname, '../../../../api/src/modules/canvas/canvas.controller.ts'), 'utf8')
const service = fs.readFileSync(path.join(__dirname, '../../../../api/src/modules/canvas/canvas.service.ts'), 'utf8')

assert(
  canvasApi.includes('export function confirmCanvasQuarantine'),
  'canvas API should expose a quarantine confirmation call',
)
assert(
  canvasApi.includes("url: '/canvas/quarantine/confirm'"),
  'quarantine confirmation should call the backend confirm endpoint',
)
assert(
  canvasApi.includes('export function fetchLatestCanvasQuarantine'),
  'canvas API should expose a latest quarantine lookup',
)
assert(
  canvasApi.includes("url: '/canvas/quarantine/latest'"),
  'latest quarantine lookup should call the backend latest endpoint',
)
assert(
  canvasApi.includes('export function dismissCanvasQuarantine'),
  'canvas API should expose a quarantine dismiss call',
)
assert(
  canvasApi.includes("url: '/canvas/quarantine/dismiss'"),
  'quarantine dismiss should call the backend dismiss endpoint',
)

assert(
  collab.includes(".on?.('stateless'"),
  'Yjs collab should listen for server stateless persist/quarantine events',
)
assert(
  collab.includes('args.onEvent?.(parsed)'),
  'Yjs stateless payloads should be forwarded through the existing event channel',
)
assert(
  collab.includes('lastAcceptedLocalDestructiveAt'),
  'Yjs collab should remember accepted local destructive changes for empty-canvas watchdog handling',
)
assert(
  collab.includes('sync-watchdog-local-destructive-empty'),
  'Yjs collab watchdog should not reconnect after an accepted local delete leaves the canvas empty',
)
assert(
  collab.includes('finishInitialSync') && collab.includes('provider-connected-fallback'),
  'Yjs collab should complete initial sync from the live doc when provider connected but sync events are missed',
)
assert(
  gateway.includes('quarantine_broadcast'),
  'Hocuspocus gateway should audit quarantine broadcast attempts',
)
assert(
  gateway.includes('documents?.get?.(name)'),
  'Hocuspocus gateway should broadcast quarantine events through the active Hocuspocus document',
)
assert(
  gateway.includes('quarantine_sse_broadcast') && gateway.includes('CanvasCollabHub.broadcast'),
  'Hocuspocus gateway should broadcast quarantine events through the SSE hub',
)
assert(
  gateway.includes('buildQuarantineSignature') && gateway.includes('quarantine_reused'),
  'Hocuspocus gateway should dedupe repeated quarantine saves for the same document state',
)
assert(
  gateway.includes('restoreLiveDocFromCanonicalSnapshot') && service.includes('restoreLiveDocFromCanonicalSnapshot'),
  'dismissing a quarantine should restore the live Yjs doc to the canonical snapshot so pending empty-doc saves cannot create a second quarantine',
)
assert(
  gateway.includes('captureExpandedBaseline') && gateway.includes('baseline_expanded'),
  'Hocuspocus gateway should update the health baseline when live collaboration adds nodes before debounce persistence',
)
assert(
  gateway.includes('server_update_received') && gateway.includes('updateBytes'),
  'Hocuspocus gateway should audit each server-side Yjs update with document counts',
)
assert(
  gateway.includes('handleObservedDocChange') && gateway.includes('canvas/persist:update-observed'),
  'Hocuspocus gateway should use a shared observed-update helper and broadcast update-observed events',
)
assert(
  gateway.includes('WeakSet<Y.Doc>') && !gateway.includes('private readonly listened = new Set<string>()'),
  'Hocuspocus gateway should dedupe update listeners by Y.Doc instance, not canvas id',
)
assert(
  gateway.includes('canvas/persist:snapshot-saved'),
  'Hocuspocus gateway should broadcast snapshot-saved after a successful snapshot save',
)
assert(
  controller.includes("@Get('events')") && controller.includes('CanvasCollabHub.subscribe'),
  'canvas controller should expose an SSE events endpoint',
)
assert(
  controller.includes('canvas_events_replay_quarantine'),
  'canvas controller should replay the latest unconsumed quarantine after SSE reconnect',
)
assert(
  controller.includes("quarantine/dev-trigger"),
  'canvas controller should expose a dev-only quarantine trigger for manual testing',
)
assert(
  view.includes('fetch(canvasEventsUrl(canvasId)') && view.includes('/canvas/events'),
  'canvas view should subscribe to the SSE events endpoint',
)
assert(
  view.includes('!collab?.connected?.value || !collab?.synced?.value'),
  'canvas view should not allow persisted node deletion before collaboration sync is complete',
)
assert(
  view.includes("'canvas/persist:update-observed'") && view.includes('serverObservedNodeIds') && view.includes('pendingPersistNodeIds'),
  'canvas view should track server-observed nodes from update-observed events',
)
assert(
  view.includes('handledQuarantineKeys') && view.includes('rememberHandledQuarantine') && view.includes('isHandledQuarantine'),
  'canvas view should suppress duplicate quarantine events after the user confirms or dismisses the same quarantine id',
)
assert(
  view.includes('pendingEmptyDeletePersistTimeoutMs') && view.includes('15 * 1000'),
  'empty-delete checking banner should stay visible long enough to cover the backend debounce/quarantine window',
)
assert(
  view.includes('clearPendingEmptyDeletePersistCheck') && view.includes("type === 'canvas/persist:snapshot-saved'"),
  'empty-delete checking banner should clear when snapshot-saved confirms there is no quarantine',
)
assert(
  view.includes('新增内容还未完成服务端确认，请稍后再清空画布'),
  'canvas view should block destructive actions while new nodes are pending server observation',
)
assert(
  !view.includes(`setInterval(() => {
    if (String(currentCanvasId.value || '') !== canvasId)`),
  'canvas view should not use the old always-on 4s quarantine polling loop',
)

for (const marker of [
  'const persistQuarantine = ref',
  "'canvas/persist:quarantine'",
  'function confirmCurrentQuarantine()',
  'function checkLatestCanvasQuarantine',
  'function startCanvasEventsStream',
  'function stopCanvasEventsStream',
  'function schedulePostDeleteQuarantineCheck',
  'pendingEmptyDeletePersistCheck',
  '正在确认清空结果',
  'selection-delete-empty',
  'function reloadCanonicalCanvas()',
  'dismissCanvasQuarantine',
  'confirmLeaveWithUnsavedCanvas',
  '检测到疑似异常清空，已暂时拦截',
  '确认清空并保存',
  '撤销清空，保留已保存版本',
  'getCanvasPersistenceDiagnostics',
  'localDocNodeCount',
  'serverObservedNodeCount',
  'serverHasNode',
  'lastServerObservedAt',
]) {
  assert(view.includes(marker), `index.vue should include quarantine persist UI marker: ${marker}`)
}

console.log('canvas quarantine persist source tests passed')
