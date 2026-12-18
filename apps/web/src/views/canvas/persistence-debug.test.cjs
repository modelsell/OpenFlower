const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const file = path.join(__dirname, 'index.vue')
const source = fs.readFileSync(file, 'utf8')

for (const marker of [
  'const recentCanvasPersistEvents',
  'function recordCanvasPersistEvent(',
  'function snapshotCanvasNodeForDebug(',
  'function dumpCanvasPersistDebug(',
  'function getCanvasPersistDebugNode(',
  'function upsertAuditImageNode(',
  'function moveAuditNode(',
  'function assertNoBrokenEdgesForDebug(',
  'dump: dumpCanvasPersistDebug',
  'getNode: getCanvasPersistDebugNode',
  'upsertAuditImageNode',
  'moveNode: moveAuditNode',
  'assertNoBrokenEdges: assertNoBrokenEdgesForDebug',
  'pendingResultKeys: Array.from(processedPendingResultKeys)',
  'recentPersistEvents: recentCanvasPersistEvents.slice()',
  'pendingResume: data?._pendingResume',
  'imgTaskId: data?.imgTaskId',
  'imgDbId: data?.imgDbId',
  'videoGenRunId: data?.videoGenRunId',
  'members: Array.isArray(data?.members)',
]) {
  assert(source.includes(marker), `index.vue should include ${marker}`)
}

assert(
  source.includes('recordCanvasPersistEvent(') && source.includes('commitCanvasNodeUpdate('),
  'commit helper should record persistence attempts for debug dump',
)
assert(
  source.includes("type: 'image'") && source.includes("title: 'P0 审计图片'"),
  'upsertAuditImageNode should create an image audit node',
)
assert(
  source.includes("safeSendCanvasCollabEvent('node_move'") || source.includes('commitCanvasNodeMove'),
  'moveNode debug helper should persist movement through the collab path',
)

console.log('canvas persistence debug source tests passed')
