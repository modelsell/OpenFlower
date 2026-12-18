require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  buildGenerationRunPatch,
  durableGenerationPayload,
  isCurrentGenerationRun,
} = require('./canvasGenerationState.ts')

const patch = buildGenerationRunPatch('image', 'task:abc', { isLoading: true })
assert.equal(patch.currentGenerationType, 'image')
assert.equal(patch.currentGenerationRunId, 'task:abc')
assert.equal(patch.isLoading, true)

assert.equal(isCurrentGenerationRun({ data: patch }, 'image', 'task:abc'), true)
assert.equal(isCurrentGenerationRun({ data: patch }, 'image', 'task:old'), false)
assert.equal(isCurrentGenerationRun({ data: {} }, 'image', 'task:old'), true)

const payload = durableGenerationPayload({ id: 'n1', patch: { data: patch } }, 'image')
assert.equal(payload.durable, true)
assert.deepEqual(payload.generation, { kind: 'image', nodeId: 'n1', runId: 'task:abc' })

console.log('canvas generation state tests passed')
