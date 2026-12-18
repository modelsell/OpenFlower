const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'useImageGen.ts'), 'utf8')

assert.ok(
  source.includes('function buildImageStartPatch'),
  'image generation should use a dedicated start patch',
)
assert.ok(
  source.includes("imgTaskId: ''"),
  'image generation start patch should clear stale imgTaskId before backend returns the new task id',
)
assert.ok(
  source.includes('imgDbId: 0'),
  'image generation start patch should clear stale imgDbId before backend returns the new db id',
)
assert.ok(
  source.includes('_pendingResume: true'),
  'image generation start patch should mark the node resumable while the backend task is pending',
)
assert.ok(
  source.includes('const startPatch = buildImageStartPatch(startToken, { imgGenInfo })')
    && source.includes('updateIfCurrent(id, startPatch as any)')
    && source.includes('sendGenerationUpdate(id, startPatch, startToken)'),
  'image submit should use the same start patch for local and collaborative updates',
)
assert.ok(
  source.includes('const taskPatch = buildImageTaskPatch(token, mid)')
    && source.includes('updateIfCurrent(id, taskPatch as any)')
    && source.includes('sendGenerationUpdate(id, taskPatch, token)'),
  'image task path should persist the real backend message id for local and collaborative updates',
)
assert.ok(
  source.includes('const dbPatch = buildImageDbPatch(token, dbId)')
    && source.includes('updateIfCurrent(id, dbPatch as any)')
    && source.includes('sendGenerationUpdate(id, dbPatch, token)'),
  'image db path should persist the real backend db id for local and collaborative updates',
)

console.log('image generation start state tests passed')
