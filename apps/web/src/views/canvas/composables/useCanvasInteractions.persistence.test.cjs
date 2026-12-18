const fs = require('fs')
const path = require('path')
const assert = require('assert')

const file = path.join(__dirname, 'useCanvasInteractions.ts')
const source = fs.readFileSync(file, 'utf8')

const start = source.indexOf('function deleteEdgeViaPopover()')
assert(start >= 0, 'deleteEdgeViaPopover should exist')
const end = source.indexOf('\n  return { edgeDelete', start)
assert(end > start, 'deleteEdgeViaPopover should end before composable return')
const body = source.slice(start, end)

assert(
  body.includes("sent = !!deps.safeSendCanvasCollabEvent('edge_remove', { id })"),
  'popover edge delete should inspect edge_remove persistence result',
)
assert(
  body.indexOf("safeSendCanvasCollabEvent('edge_remove', { id })") < body.indexOf('deps.graph.removeEdgeById(id)'),
  'popover edge delete should persist before local edge removal',
)
assert(body.includes('if (!sent) return'), 'popover edge delete should not mutate locally when persistence is rejected')

console.log('canvas interaction persistence tests passed')
