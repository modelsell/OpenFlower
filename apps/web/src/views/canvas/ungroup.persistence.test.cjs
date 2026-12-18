const fs = require('fs')
const path = require('path')
const assert = require('assert')

const file = path.join(__dirname, 'index.vue')
const source = fs.readFileSync(file, 'utf8')

const start = source.indexOf('function ungroupSelectedNodes()')
assert(start >= 0, 'ungroupSelectedNodes should exist')
const end = source.indexOf('\nfunction updateGroupBounds', start)
assert(end > start, 'ungroupSelectedNodes should end before updateGroupBounds')
const body = source.slice(start, end)

assert(
  body.includes('const persistedGroupIds = new Set<string>()'),
  'ungroup should track only group removals accepted by collab persistence',
)
assert(
  body.includes("const sent = safeSendCanvasCollabEvent('node_remove', { id: gid })"),
  'ungroup should inspect node_remove persistence result',
)
assert(
  body.includes('if (!persistedGroupIds.size) {') && body.includes('画布还在同步中，请稍后再取消分组') && body.includes('\n    return\n'),
  'ungroup should not mutate local canvas when destructive persistence is rejected',
)
assert(
  body.includes('!persistedGroupIds.has(String((n as any)?.id || \'\'))'),
  'ungroup local state should remove only persisted group ids',
)

console.log('ungroup persistence tests passed')
