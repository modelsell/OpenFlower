const fs = require('fs')
const path = require('path')
const assert = require('assert')

const source = fs.readFileSync(path.join(__dirname, 'hocuspocus.gateway.ts'), 'utf8')

assert(
  source.includes('const saveStages'),
  'saveCanvasState should track per-stage persistence status'
)

for (const key of ['redisSnapshot', 'redisMeta', 'mysqlSnapshot', 'mysqlCanvasContent']) {
  assert(
    source.includes(`${key}:`),
    `saveStages should include ${key}`
  )
}

assert(
  /type:\s*'canvas\/persist:snapshot-saved'[\s\S]*saveStages/.test(source),
  'snapshot-saved event should include saveStages'
)

console.log('hocuspocus saveStages regression passed')
