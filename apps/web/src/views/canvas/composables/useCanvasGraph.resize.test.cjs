require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const { useCanvasGraph } = require('./useCanvasGraph.ts')

function createGraphHarness() {
  const nodes = {
    value: [
      {
        id: 'node-1',
        type: 'text',
        position: { x: 0, y: 0 },
        style: { width: '360px', height: '240px', zIndex: 4 },
        data: { content: 'hello' },
      },
    ],
  }
  const edges = { value: [] }
  const commits = []
  const frames = []
  let historyCount = 0
  let applyCount = 0
  const graph = useCanvasGraph({
    nodes,
    edges,
    sanitizeNodes: (list) => list,
    sanitizeEdges: (list) => list,
    idsEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    edgeIndex: { rebuildEdgeIndex: () => {} },
    loadingState: { refreshNodeLoadingMap: () => {} },
    changeHandlers: {
      findNode: (id) => nodes.value.find((node) => String(node.id) === String(id)),
      applyNodeChanges: () => { applyCount += 1 },
      updateNodeLoadingState: () => {},
      onNodeResizeFrame: (id, stylePatch) => frames.push({ id, stylePatch }),
      onNodeResizeCommit: (id, stylePatch) => commits.push({ id, stylePatch }),
      pushHistory: () => { historyCount += 1 },
    },
  })
  return { graph, nodes, commits, frames, getApplyCount: () => applyCount, getHistoryCount: () => historyCount }
}

{
  const { graph, nodes, commits, getHistoryCount } = createGraphHarness()

  graph.handleNodesChange([
    {
      id: 'node-1',
      type: 'dimensions',
      dimensions: { width: 360, height: 240 },
      resizing: false,
    },
  ])

  assert.deepEqual(nodes.value[0].style, { width: '360px', height: '240px', zIndex: 4 })
  assert.deepEqual(commits, [
    { id: 'node-1', stylePatch: { width: '360px', height: '240px' } },
  ])
  assert.equal(getHistoryCount(), 1)
}

{
  const { graph, nodes, commits, frames, getApplyCount, getHistoryCount } = createGraphHarness()

  graph.handleNodesChange([
    {
      id: 'node-1',
      type: 'dimensions',
      dimensions: { width: 420, height: 260 },
      resizing: true,
    },
  ])

  assert.equal(getApplyCount(), 1)
  assert.deepEqual(nodes.value[0].style, { width: '420px', height: '260px', zIndex: 4 })
  assert.deepEqual(frames, [{ id: 'node-1', stylePatch: { width: '420px', height: '260px' } }])
  assert.deepEqual(commits, [])
  assert.equal(getHistoryCount(), 0)
}

{
  const { graph, nodes, commits, frames, getApplyCount, getHistoryCount } = createGraphHarness()

  graph.handleNodesChange([
    {
      id: 'node-1',
      type: 'dimensions',
      dimensions: { width: 420, height: 260 },
    },
  ])

  assert.equal(getApplyCount(), 1)
  assert.deepEqual(nodes.value[0].style, { width: '360px', height: '240px', zIndex: 4 })
  assert.deepEqual(frames, [])
  assert.deepEqual(commits, [])
  assert.equal(getHistoryCount(), 0)
}

{
  const { graph, nodes, commits, frames, getApplyCount, getHistoryCount } = createGraphHarness()

  graph.handleNodesChange([
    {
      id: 'node-1',
      type: 'dimensions',
      dimensions: { width: 0, height: 0 },
      resizing: true,
    },
  ])

  assert.equal(getApplyCount(), 0)
  assert.deepEqual(nodes.value[0].style, { width: '360px', height: '240px', zIndex: 4 })
  assert.deepEqual(frames, [{ id: 'node-1', stylePatch: null }])
  assert.deepEqual(commits, [])
  assert.equal(getHistoryCount(), 0)
}
