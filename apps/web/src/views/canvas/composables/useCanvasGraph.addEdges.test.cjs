const fs = require('fs')
const path = require('path')
const assert = require('assert')

const source = fs.readFileSync(path.join(__dirname, 'useCanvasGraph.ts'), 'utf8')
const addEdgesStart = source.indexOf('function addEdges')
assert(addEdgesStart >= 0, 'useCanvasGraph should define addEdges')
const addEdgesEnd = source.indexOf('function setNodes', addEdgesStart)
assert(addEdgesEnd > addEdgesStart, 'test should isolate addEdges implementation')
const addEdgesSource = source.slice(addEdgesStart, addEdgesEnd)

assert(
  addEdgesSource.includes('existingEdgeIds'),
  'addEdges should check existing UI edge ids before appending'
)

assert(
  /filter\(\(e: any\) =>[\s\S]*existingEdgeIds\.has\(id\)[\s\S]*return false/.test(addEdgesSource),
  'addEdges should drop incoming edges whose id already exists in the UI array'
)

assert(
  addEdgesSource.includes('existingEdgeIds.add(id)'),
  'addEdges should also dedupe duplicate ids within the incoming batch'
)

assert(
  addEdgesSource.includes('if (!arr.length) return'),
  'addEdges should no-op when every incoming edge is a duplicate'
)

console.log('useCanvasGraph addEdges duplicate regression passed')
