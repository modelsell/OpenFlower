const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const apiFile = path.join(__dirname, '../../api/canvasProject.ts')
const apiSource = fs.readFileSync(apiFile, 'utf8')

assert(
  apiSource.includes('export function consumeCanvasPendingTask'),
  'canvasProject api should expose consumeCanvasPendingTask',
)
assert(
  apiSource.includes("url: '/canvas/tasks/consume'"),
  'consumeCanvasPendingTask should call /canvas/tasks/consume',
)

const indexFile = path.join(__dirname, 'index.vue')
const source = fs.readFileSync(indexFile, 'utf8')

for (const marker of [
  'const processedPendingResultKeys = new Set<string>()',
  'function buildPendingResultKey(',
  'function isPendingResultAlreadyApplied(',
  'async function consumePendingTaskResult(',
  '[canvas-pending] skip already applied',
  '[canvas-pending] consume accepted',
  '[canvas-pending] consume failed',
]) {
  assert(source.includes(marker), `index.vue should include ${marker}`)
}

assert(
  source.includes('if (processedPendingResultKeys.has(resultKey))'),
  'pending recovery should skip duplicate resultKey in the same page lifecycle',
)
assert(
  source.includes('if (isPendingResultAlreadyApplied(task, d, url))'),
  'pending image recovery should skip already-applied image results',
)
const appliedImageBranch = source.slice(
  source.indexOf('if (isPendingResultAlreadyApplied(task, d, url))'),
  source.indexOf('if (isPendingResultAlreadyApplied(task, d, finalUrl))'),
)
assert(
  appliedImageBranch.includes('imageApi.settle(nid'),
  'already-applied image pending results should settle runtime fake progress before skipping',
)
assert(
  source.includes('if (isPendingResultAlreadyApplied(task, d, finalUrl))'),
  'pending video recovery should skip already-applied video results',
)
const appliedVideoBranch = source.slice(
  source.indexOf('if (isPendingResultAlreadyApplied(task, d, finalUrl))'),
  source.indexOf('continue', source.indexOf('await consumePendingTaskResult(task, resultKey)', source.indexOf('if (isPendingResultAlreadyApplied(task, d, finalUrl))'))) + 'continue'.length,
)
assert(
  appliedVideoBranch.includes('videoApi.settle(nid'),
  'already-applied video pending results should settle runtime fake progress before skipping',
)
assert(
  appliedVideoBranch.includes('setEdgesRunningFor(nid, false)'),
  'already-applied video pending results should stop running edges before skipping',
)
const appliedMusicBranch = source.slice(
  source.lastIndexOf('if (isPendingResultAlreadyApplied(task, d, finalUrl))'),
  source.indexOf('continue', source.indexOf('await consumePendingTaskResult(task, resultKey)', source.lastIndexOf('if (isPendingResultAlreadyApplied(task, d, finalUrl))'))) + 'continue'.length,
)
assert(
  appliedMusicBranch.includes('clearActiveMusicRunIfCurrent(nid, taskRunId)'),
  'already-applied music pending results should clear active runtime before skipping',
)
assert(
  appliedMusicBranch.includes('setEdgesRunningFor(nid, false)'),
  'already-applied music pending results should stop running edges before skipping',
)
assert(
  source.includes("if (commitCanvasNodeUpdate(nid, patch, { reason: 'pending-image-result' }))"),
  'pending image consume should only run after confirmed image node update',
)
assert(
  source.includes("if (commitCanvasNodeUpdate(nid, patch, { reason: 'pending-video-result' }))"),
  'pending video consume should only run after confirmed video node update',
)
assert(
  source.includes("if (commitCanvasNodeUpdate(nid, patch, { reason: 'pending-music-result' }))"),
  'pending music consume should only run after confirmed music node update',
)

console.log('canvas pending consume tests passed')
