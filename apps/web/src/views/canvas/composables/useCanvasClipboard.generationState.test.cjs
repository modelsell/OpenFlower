const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'useCanvasClipboard.ts'), 'utf8')

const sanitizeStart = source.indexOf('function sanitizeClipboardData')
const sanitizeEnd = source.indexOf('function buildSelectionClipboardPayload')
assert.ok(sanitizeStart >= 0 && sanitizeEnd > sanitizeStart, 'sanitizeClipboardData should exist')

const sanitizeBody = source.slice(sanitizeStart, sanitizeEnd)
for (const field of [
  'currentGenerationType',
  'currentGenerationRunId',
  'currentGenerationUpdatedAt',
  'videoGenRunId',
  '_pendingResume',
]) {
  assert.ok(
    sanitizeBody.includes(field),
    `clipboard sanitization should clear copied generation field: ${field}`,
  )
}

assert.ok(
  /const data = sanitizeClipboardData\(it\.data \|\| \{\}\)/.test(source),
  'selection paste should sanitize payload node data before creating new nodes',
)
assert.ok(
  /data: sanitizeClipboardData\(payload\.data \|\| \{\}\)/.test(source),
  'single-node paste should sanitize payload node data before creating new nodes',
)
assert.ok(
  /data: sanitizeClipboardData\(base\.data \|\| \{\}\)/.test(source),
  'duplicateNode should sanitize source node data before creating the duplicate',
)
assert.ok(
  /data: sanitizeClipboardData\(obj\.data \|\| \{\}\)/.test(source),
  'JSON paste should sanitize payload node data before creating new nodes',
)

console.log('canvas clipboard generation state tests passed')
