const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'useVideoGen.ts'), 'utf8')

assert.ok(
  source.includes('function buildVideoStartPatch'),
  'video generation should use a dedicated start patch',
)
assert.ok(
  source.includes("videoGenRunId: ''"),
  'video generation start patch should clear stale videoGenRunId before backend returns the new dbId',
)
assert.ok(
  source.includes('_pendingResume: true'),
  'video generation start patch should mark the node resumable while the backend task is pending',
)
assert.ok(
  (source.match(/buildVideoStartPatch\(startingRunId\)/g) || []).length >= 2,
  'both video submit paths should use the same start patch for local and collaborative updates',
)
assert.ok(
  (source.match(/buildVideoRunPatch\(String\(dbId\)\)/g) || []).length >= 2,
  'both video submit paths should persist the real backend run id for local and collaborative updates',
)
assert.ok(
  source.includes('body.catalogModel = payload.catalogModel || payload.mode'),
  'built video requests should preserve the selected catalog model instead of using the runtime mode',
)

console.log('video generation start state tests passed')
