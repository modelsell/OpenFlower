const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const file = path.join(__dirname, 'index.vue')
const source = fs.readFileSync(file, 'utf8')

assert(
  source.includes("import { createCanvasPersistenceGuard } from './composables/utils/canvasPersistenceGuard'"),
  'index.vue should use the centralized canvas persistence guard',
)

assert(
  source.includes('const canvasPersistence = createCanvasPersistenceGuard'),
  'index.vue should instantiate the persistence guard',
)

const createStart = source.indexOf('function createNodeAt(')
assert(createStart >= 0, 'createNodeAt should exist')
const createEnd = source.indexOf('\nfunction addTextNode()', createStart)
assert(createEnd > createStart, 'createNodeAt should end before addTextNode')
const createNodeAt = source.slice(createStart, createEnd)

assert(
  source.includes('function createCanvasNodeId()'),
  'index.vue should centralize canvas node id generation',
)
assert(
  createNodeAt.includes('const id = String(opts?.customId || createCanvasNodeId())'),
  'createNodeAt should not use Date.now() as the default id source',
)
assert(
  createNodeAt.includes('const added = canvasPersistence.commitNodeAdd(addedNode)'),
  'createNodeAt should check the node_add persistence result',
)
assert(
  createNodeAt.indexOf('const added = canvasPersistence.commitNodeAdd(addedNode)') < createNodeAt.indexOf('pushHistory()'),
  'createNodeAt should confirm node_add before history is recorded',
)
assert(
  createNodeAt.includes('if (!added)'),
  'createNodeAt should handle node_add failure explicitly',
)
assert(
  createNodeAt.includes('graph.removeNodesByIds([id])'),
  'createNodeAt should rollback the optimistic local node when node_add is rejected',
)

assert(
  source.includes('function commitCanvasNodeUpdate('),
  'index.vue should expose a single helper for confirmed node_update writes',
)
assert(
  source.includes('function ensureGenerationNodeObserved('),
  'index.vue should soft-gate generation when the node is not yet observed by the server',
)
assert(
  source.includes("ensureGenerationNodeObserved(id, 'image')"),
  'image generation should check node observation before starting',
)
assert(
  source.includes("ensureGenerationNodeObserved(id, 'video')"),
  'video generation should check node observation before starting',
)

// Live image streams are covered by canvasGenerationIdentity.spec.ts. The
// pending recovery path must still persist images restored on a later visit.
assert(source.includes('imageApi.resumeByTask(') && source.includes('imageApi.resumeByDbId('),
  'image recovery should handle both task and database IDs')
for (const marker of [
  "reason: 'pending-image-result'",
  "reason: 'pending-video-result'",
  "reason: 'pending-music-result'",
  "reason: 'music-stream-result'",
  "reason: 'collage-result'",
  "reason: 'watermark-result'",
  "reason: 'multi-angle-result'",
]) {
  assert(source.includes(marker), `final media persistence path should include ${marker}`)
}

for (const fileName of ['useImageGen.ts', 'useVideoGen.ts']) {
  const genSource = fs.readFileSync(path.join(__dirname, 'composables', fileName), 'utf8')
  assert(
    genSource.includes('durableGenerationPayload'),
    `${fileName} should mark generation-critical node_update payloads as durable`,
  )
  assert(
    genSource.includes('currentGenerationRunId'),
    `${fileName} should persist a unified currentGenerationRunId`,
  )
  assert(
    genSource.includes('stale result ignored'),
    `${fileName} should log stale generation results instead of silently overwriting or dropping`,
  )
}

console.log('canvas persistence confirmation source tests passed')
