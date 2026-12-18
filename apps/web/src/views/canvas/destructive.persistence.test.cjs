const fs = require('fs')
const path = require('path')
const assert = require('assert')

const file = path.join(__dirname, 'index.vue')
const source = fs.readFileSync(file, 'utf8')

function functionBody(name, nextName) {
  const start = source.indexOf(`function ${name}(`)
  assert(start >= 0, `${name} should exist`)
  const end = source.indexOf(`\nfunction ${nextName}`, start)
  assert(end > start, `${name} should end before ${nextName}`)
  return source.slice(start, end)
}

assert(source.includes('function warnCanvasSyncing('), 'index should centralize sync warning copy')
assert(source.includes('function canPersistNodeRemoves('), 'index should preflight node removals against Y.Doc')
assert(source.includes('function hasPendingPersistNodesFor('), 'index should scope pending removal checks to the target ids')
assert(source.includes('function canPersistEdgeRemove('), 'index should preflight edge removal against Y.Doc')

const clearAll = functionBody('clearAll', 'syncEdgeRunningWithNodes')
assert(
  clearAll.indexOf("const opId = createCanvasOpId('canvas_clear')") >= 0,
  'clearAll should create an opId before sending canvas_clear',
)
assert(
  clearAll.indexOf("const sent = safeSendCanvasCollabEvent('canvas_clear', { opId })") >= 0,
  'clearAll should inspect canvas_clear persistence result',
)
assert(
  clearAll.indexOf("const sent = safeSendCanvasCollabEvent('canvas_clear', { opId })") < clearAll.indexOf('applyNodesAndEdges([], [], false)'),
  'clearAll should persist before clearing local canvas',
)
assert(clearAll.includes('if (!sent)'), 'clearAll should reject local clear when persistence is rejected')
assert(clearAll.includes('trackPendingDestructiveOp({'), 'clearAll should track the destructive op for ack/timeout rollback')

const deleteNode = functionBody('deleteNode', 'deleteSelection')
assert(
  deleteNode.indexOf("const opId = createCanvasOpId('node_remove')") >= 0,
  'deleteNode should create an opId before sending node_remove',
)
assert(
  deleteNode.indexOf("const sent = safeSendCanvasCollabEvent('node_remove', { id, opId })") >= 0,
  'deleteNode should inspect node_remove persistence result',
)
assert(
  deleteNode.indexOf("const sent = safeSendCanvasCollabEvent('node_remove', { id, opId })") < deleteNode.indexOf('graph.removeNodesByIds([id])'),
  'deleteNode should persist before local removal',
)
assert(deleteNode.includes('if (!sent)'), 'deleteNode should reject local removal when persistence is rejected')
assert(deleteNode.includes('trackPendingDestructiveOp({'), 'deleteNode should track the destructive op for ack/timeout rollback')

const deleteSelection = functionBody('deleteSelection', 'getTextContent')
assert(
  deleteSelection.includes('if (!canPersistNodeRemoves(editableIds))'),
  'deleteSelection should preflight all selected ids before sending partial deletes',
)
assert(
  deleteSelection.indexOf("const opId = createCanvasOpId('node_remove')") >= 0,
  'deleteSelection should create an opId before sending node_remove',
)
assert(
  deleteSelection.indexOf("const sent = safeSendCanvasCollabEvent('node_remove', { ids: editableIds, opId })") >= 0,
  'deleteSelection should persist selected ids in a single batch node_remove',
)
assert(
  deleteSelection.indexOf("const sent = safeSendCanvasCollabEvent('node_remove', { ids: editableIds, opId })") < deleteSelection.indexOf('graph.removeNodesByIds(editableIds)'),
  'deleteSelection should persist all node removals before local batch removal',
)
assert(deleteSelection.includes('if (!sent)'), 'deleteSelection should avoid partial local deletion')
assert(deleteSelection.includes('trackPendingDestructiveOp({'), 'deleteSelection should track the destructive op for ack/timeout rollback')

console.log('destructive persistence tests passed')
