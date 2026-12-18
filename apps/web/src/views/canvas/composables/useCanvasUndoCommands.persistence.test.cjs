const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')

const ts = require(path.join(__dirname, '../../../../node_modules/typescript'))

function loadUndoModule() {
  const file = path.join(__dirname, 'useCanvasUndoCommands.ts')
  const source = fs.readFileSync(file, 'utf8')
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
  }).outputText
  const mod = new Module(file)
  mod.filename = file
  mod.paths = Module._nodeModulePaths(path.dirname(file))
  mod.require = (id) => {
    if (id === 'vue') return { ref: (value) => ({ value }) }
    return require(id)
  }
  mod._compile(js, file)
  return mod.exports
}

function makeDeps({ safeSendResult }) {
  const nodes = { value: [{ id: 'n1', type: 'image', data: {} }] }
  const edges = { value: [{ id: 'e1', source: 'n1', target: 'n2' }] }
  const calls = []
  const deps = {
    nodes,
    edges,
    graph: {
      addNodes(list) { nodes.value = [...nodes.value, ...list] },
      addEdges(list) { edges.value = [...edges.value, ...list] },
      removeNodesByIds(ids) { nodes.value = nodes.value.filter((node) => !ids.includes(String(node.id || ''))) },
      removeEdgeById(id) { edges.value = edges.value.filter((edge) => String(edge.id || '') !== String(id || '')) },
      setNodes(list) { nodes.value = list },
    },
    safeSendCanvasCollabEvent(type, payload) {
      calls.push({ type, payload })
      if (typeof safeSendResult === 'function') return safeSendResult(type, payload, calls.length)
      return safeSendResult
    },
    updateNodeInternals() {},
    afterApply() {},
    message: { warning() {} },
  }
  return { deps, nodes, edges, calls }
}

{
  const { useCanvasUndoCommands } = loadUndoModule()
  const { deps, nodes, calls } = makeDeps({ safeSendResult: false })
  const undo = useCanvasUndoCommands(deps)
  undo.undoPast.value = [{ ts: Date.now(), commands: [{ type: 'node.add', node: { id: 'n1', type: 'image', data: {} } }] }]
  undo.undoCanvas()
  assert.equal(nodes.value.some((node) => node.id === 'n1'), true)
  assert.deepEqual(calls.map((call) => call.type), ['node_remove'])
}

{
  const { useCanvasUndoCommands } = loadUndoModule()
  const { deps, edges, calls } = makeDeps({ safeSendResult: false })
  const undo = useCanvasUndoCommands(deps)
  undo.undoPast.value = [{ ts: Date.now(), commands: [{ type: 'edge.add', edge: { id: 'e1', source: 'n1', target: 'n2' } }] }]
  undo.undoCanvas()
  assert.equal(edges.value.some((edge) => edge.id === 'e1'), true)
  assert.deepEqual(calls.map((call) => call.type), ['edge_remove'])
}

{
  const { useCanvasUndoCommands } = loadUndoModule()
  const { deps, nodes, calls } = makeDeps({ safeSendResult: false })
  nodes.value = []
  const undo = useCanvasUndoCommands(deps)
  undo.undoFuture.value = [{ ts: Date.now(), commands: [{ type: 'node.add', node: { id: 'n1', type: 'image', data: {} } }] }]
  undo.redoCanvas()
  assert.equal(nodes.value.some((node) => node.id === 'n1'), false)
  assert.deepEqual(calls.map((call) => call.type), ['node_add'])
}

{
  const { useCanvasUndoCommands } = loadUndoModule()
  const { deps, nodes, edges, calls } = makeDeps({
    safeSendResult: (type) => type === 'node_add',
  })
  nodes.value = [{ id: 'n2', type: 'image', data: {} }]
  edges.value = []
  const undo = useCanvasUndoCommands(deps)
  undo.undoPast.value = [{
    ts: Date.now(),
    commands: [{
      type: 'node.remove',
      node: { id: 'n1', type: 'image', data: {} },
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
    }],
  }]
  undo.undoCanvas()
  assert.equal(nodes.value.some((node) => node.id === 'n1'), true)
  assert.equal(edges.value.some((edge) => edge.id === 'e1'), false)
  assert.deepEqual(calls.map((call) => call.type), ['node_add', 'edge_add'])
}

console.log('undo persistence tests passed')
