const fs = require('fs')
const path = require('path')
const assert = require('assert')

const file = path.join(__dirname, 'index.vue')
const source = fs.readFileSync(file, 'utf8')

const start = source.indexOf('function groupSelectedNodes()')
assert(start >= 0, 'groupSelectedNodes should exist')
const end = source.indexOf('\nfunction ungroupSelectedNodes', start)
assert(end > start, 'groupSelectedNodes should end before ungroupSelectedNodes')
const body = source.slice(start, end)
const dragStart = source.indexOf('onNodeDragStart(({ node }) => {')
assert(dragStart >= 0, 'group drag start handler should exist')
const dragStartEnd = source.indexOf('\n  })', dragStart)
assert(dragStartEnd > dragStart, 'group drag start handler should be bounded')
const dragStartBody = source.slice(dragStart, dragStartEnd)

assert(
  body.includes("if (!collab?.connected?.value)"),
  'grouping should not create local-only groups while collab is disconnected',
)
assert(
  body.includes("const added = safeSendCanvasCollabEvent('node_add', { id: groupId, node: groupNode })"),
  'grouping should inspect node_add persistence result',
)
assert(
  body.indexOf("const added = safeSendCanvasCollabEvent('node_add', { id: groupId, node: groupNode })") < body.indexOf('applyNodesAndEdges(nextNodes, nextEdges)'),
  'grouping should persist the group before mutating local canvas state',
)
assert(
  body.includes("if (!added) {") && body.includes('画布还在同步中，请稍后再成组'),
  'grouping should surface rejected persistence instead of pretending success',
)
assert(
  dragStartBody.includes('const currentGroupNode = (findNode(id) as any) || node'),
  'group drag should use the freshest group node data instead of the possibly stale drag event node',
)
assert(
  dragStartBody.includes('(findNode(String((n as any)?.id || \'\')) as any) || n'),
  'multi-group drag should refresh selected group nodes before reading members',
)

console.log('group persistence tests passed')
