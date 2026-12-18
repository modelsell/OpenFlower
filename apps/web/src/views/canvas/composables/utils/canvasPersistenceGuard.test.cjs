require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')

const {
  createCanvasPersistenceGuard,
} = require('./canvasPersistenceGuard.ts')

function makeNode(id = 'n1') {
  return {
    id,
    type: 'image',
    data: {
      title: 'Image',
      content: 'https://cdn.example.com/a.png',
    },
  }
}

{
  const nodes = { value: [makeNode()] }
  const sent = []
  const guard = createCanvasPersistenceGuard({
    currentCanvasId: { value: 'canvas-a' },
    nodes,
    getCollabState: () => ({ connected: true, synced: true, queuedCount: 0 }),
    updateNodeData(id, patch) {
      const node = nodes.value.find((n) => n.id === id)
      node.data = { ...node.data, ...patch }
    },
    safeSendCanvasCollabEvent(type, payload) {
      sent.push({ type, payload })
      return false
    },
    warn() {},
  })

  const ok = guard.commitNodeAdd(nodes.value[0])
  assert.equal(ok, false)
  assert.equal(nodes.value[0].data._persistStatus, 'failed')
  assert.match(nodes.value[0].data._persistError, /node_add/)
  assert.equal(sent[0].type, 'node_add')
}

{
  const nodes = { value: [makeNode()] }
  const guard = createCanvasPersistenceGuard({
    currentCanvasId: { value: 'canvas-a' },
    nodes,
    getCollabState: () => ({ connected: true, synced: true, queuedCount: 0 }),
    updateNodeData(id, patch) {
      const node = nodes.value.find((n) => n.id === id)
      node.data = { ...node.data, ...patch }
    },
    safeSendCanvasCollabEvent() {
      return true
    },
    warn() {},
  })

  nodes.value[0].data._persistStatus = 'failed'
  nodes.value[0].data._persistError = 'old'
  const ok = guard.commitNodeAdd(nodes.value[0])
  assert.equal(ok, true)
  assert.equal(nodes.value[0].data._persistStatus, 'pending')
  assert.equal(nodes.value[0].data._persistError, undefined)
}

{
  const nodes = { value: [makeNode()] }
  const guard = createCanvasPersistenceGuard({
    currentCanvasId: { value: 'canvas-a' },
    nodes,
    getCollabState: () => ({ connected: true, synced: true, queuedCount: 0 }),
    updateNodeData(id, patch) {
      const node = nodes.value.find((n) => n.id === id)
      node.data = { ...node.data, ...patch }
    },
    safeSendCanvasCollabEvent() {
      return true
    },
    warn() {},
  })

  guard.commitNodeAdd(nodes.value[0])
  assert.equal(nodes.value[0].data._persistStatus, 'pending')
  guard.markNodeObserved('n1')
  assert.equal(nodes.value[0].data._persistStatus, undefined)
  assert.equal(nodes.value[0].data._persistError, undefined)
}

{
  const nodes = { value: [makeNode()] }
  const guard = createCanvasPersistenceGuard({
    currentCanvasId: { value: 'canvas-a' },
    nodes,
    getCollabState: () => ({ connected: false, synced: false, queuedCount: 2 }),
    updateNodeData(id, patch) {
      const node = nodes.value.find((n) => n.id === id)
      node.data = { ...node.data, ...patch }
    },
    safeSendCanvasCollabEvent() {
      return false
    },
    warn() {},
  })

  const patch = { data: { content: 'https://cdn.example.com/result.png', isLoading: false } }
  const ok = guard.commitNodeUpdate('n1', patch, { reason: 'image-result' })
  assert.equal(ok, false)
  assert.equal(nodes.value[0].data.content, 'https://cdn.example.com/result.png')
  assert.equal(nodes.value[0].data._persistStatus, 'failed')
  assert.match(nodes.value[0].data._persistError, /image-result/)
}

{
  const nodes = { value: [makeNode()] }
  const sent = []
  const guard = createCanvasPersistenceGuard({
    currentCanvasId: { value: 'canvas-a' },
    nodes,
    getCollabState: () => ({ connected: true, synced: true, queuedCount: 0 }),
    updateNodeData(id, patch) {
      const node = nodes.value.find((n) => n.id === id)
      node.data = { ...node.data, ...patch }
    },
    safeSendCanvasCollabEvent(type, payload) {
      sent.push({ type, payload })
      return true
    },
    warn() {},
  })

  nodes.value[0].data._persistStatus = 'failed'
  const ok = guard.retryPersistNode('n1')
  assert.equal(ok, true)
  assert.equal(sent[0].type, 'node_add')
  assert.equal(nodes.value[0].data._persistStatus, 'pending')
}

console.log('canvas persistence guard tests passed')
