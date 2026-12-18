const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const Y = require('yjs')
require('esbuild-register/dist/node').register({ target: 'es2020' })

const ts = require(path.join(__dirname, '../../../../node_modules/typescript'))

function loadCollabModule() {
  const file = path.join(__dirname, 'useYjsCollab.ts')
  const source = fs.readFileSync(file, 'utf8').replace(/\(import\.meta as any\)/g, 'importMeta')
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
  }).outputText
  const mod = new Module(file)
  mod.filename = file
  mod.paths = Module._nodeModulePaths(path.dirname(file))
  const queueItems = []
  class ProviderStub {
    constructor(options) {
      this.url = options.url
      this.document = options.document
      this.handlers = {}
      this.onceHandlers = {}
      this.awareness = {
        setLocalState() {},
        setLocalStateField() {},
        on() {},
        getStates: () => new Map(),
      }
      ProviderStub.last = this
    }
    on(name, cb) { this.handlers[name] = cb }
    once(name, cb) { this.onceHandlers[name] = cb }
    emit(name, value) {
      if (this.handlers[name]) this.handlers[name](value)
      if (this.onceHandlers[name]) {
        const cb = this.onceHandlers[name]
        delete this.onceHandlers[name]
        cb(value)
      }
    }
    destroy() {}
  }
  mod.require = (id) => {
    if (id === 'vue') return { ref: (value) => ({ value }), shallowRef: (value) => ({ value }) }
    if (id === 'yjs') return Y
    if (id === '@hocuspocus/provider') return { HocuspocusProvider: ProviderStub }
    if (id === 'y-websocket') return { WebsocketProvider: ProviderStub }
    if (id === './useLocalOpsQueue') {
      return {
        useLocalOpsQueue: () => ({
          pending: { value: queueItems },
          init() {},
          enqueue(type, payload) { queueItems.push({ type, payload }); return true },
          drain(apply) {
            const items = queueItems.splice(0, queueItems.length)
            for (const item of items) apply(item)
          },
          clear() { queueItems.length = 0 },
        }),
      }
    }
    if (id === './utils/sanitize') {
      return {
        inferCanvasNodeType: (node) => node && node.type,
        isValidCanvasNodeType: (type) => !!type,
        sanitizeNodePayload: (node) => ({ ...node }),
        sanitizeNodes: (nodes) => nodes,
        sanitizeEdges: (edges) => edges,
      }
    }
    return require(id)
  }
  mod._compile(`const importMeta = { env: { VITE_GLOB_API_URL: 'http://localhost/api' } };\n${js}`, file)
  return { ...mod.exports, ProviderStub, queueItems }
}

function makeArgs() {
  return {
    currentCanvasId: { value: 'canvas-a' },
    clientId: { value: 'client-a' },
    project: (p) => p,
    updateNodeInternals() {},
    nodes: { value: [] },
    edges: { value: [] },
    shareActive: { value: true },
    editingDisabled: { value: false },
    lastPoint: { value: null },
  }
}

global.window = { location: { href: 'http://localhost/canvas' } }
global.window.localStorage = {
  getItem(key) { return key === 'SECRET_TOKEN' ? 'token-a' : null },
}

;(async () => {
{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  assert.equal(ProviderStub.last.url, 'ws://localhost/api/canvas/yjs')
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  const doc = collab.getDoc()
  doc.getMap('nodes').set('n1', { type: 'image' })
  args.nodes.value = [{ id: 'n1', type: 'image' }]
  ProviderStub.last.emit('status', { status: 'connected' })
  assert.equal(collab.safeSend('node_remove', { id: 'n1' }), false)
  assert.equal(doc.getMap('nodes').has('n1'), true)
  collab.close()
}

{
  const { useYjsCollab, queueItems } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  assert.equal(collab.safeSend('node_add', { id: 'n1', node: { id: 'n1', type: 'image' } }), false)
  assert.equal(collab.getDoc().getMap('nodes').has('n1'), false)
  assert.deepEqual(queueItems.map((it) => it.type), [])
  collab.close()
}

{
  const { useYjsCollab, ProviderStub, queueItems } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  assert.equal(collab.safeSend('node_add', { id: 'g1', node: { id: 'g1', type: 'group', data: { members: ['n1', 'n2'] } } }), false)
  assert.equal(collab.getDoc().getMap('nodes').has('g1'), false)
  assert.deepEqual(queueItems, [])
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  assert.equal(collab.safeSend('node_add', { id: 'n1', node: { id: 'n1', type: 'image' } }), true)
  assert.equal(collab.getDoc().getMap('nodes').has('n1'), true)
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  assert.equal(collab.safeSend('node_add', { id: 'n1', opId: 'op-add-1', node: { id: 'n1', type: 'image' } }), true)
  const ops = collab.getDoc().getMap('meta').get('recentCanvasOps')
  assert.equal(ops.length, 1)
  assert.equal(ops[0].type, 'node_add')
  assert.equal(ops[0].opId, 'op-add-1')
  assert.deepEqual(ops[0].ids, ['n1'])
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  assert.equal(collab.safeSend('node_remove', { id: 'missing' }), false)
  assert.equal(collab.safeSend('edge_remove', { id: 'missing-edge' }), false)
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  const doc = collab.getDoc()
  const yNodes = doc.getMap('nodes')
  const yEdges = doc.getMap('edges')
  yNodes.set('n1', { type: 'image' })
  yNodes.set('n2', { type: 'image' })
  yEdges.set('e1', { source: 'n1', target: 'n2' })
  assert.equal(collab.safeSend('node_remove', { ids: ['n1', 'n2'] }), true)
  assert.equal(yNodes.has('n1'), false)
  assert.equal(yNodes.has('n2'), false)
  assert.equal(yEdges.has('e1'), false)
  const intents = doc.getMap('meta').get('recentDestructiveIntents')
  assert.deepEqual(intents[0].ids, ['n1', 'n2'])
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  const doc = collab.getDoc()
  doc.getMap('nodes').set('n1', { type: 'image' })
  assert.equal(collab.safeSend('node_remove', { id: 'n1', opId: 'op-remove-1' }), true)
  const intents = doc.getMap('meta').get('recentDestructiveIntents')
  assert.equal(intents.length, 1)
  assert.equal(intents[0].type, 'node_remove')
  assert.equal(intents[0].opId, 'op-remove-1')
  assert.deepEqual(intents[0].ids, ['n1'])
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  const doc = collab.getDoc()
  doc.getMap('nodes').set('n1', { type: 'image', style: { width: '240px' } })
  args.nodes.value = [{ id: 'n1', type: 'image', style: { width: '240px' } }]
  assert.equal(collab.safeSend('node_update', { id: 'n1', patch: { style: { width: '320px' } } }), true)
  assert.equal(doc.getMap('meta').get('recentDestructiveIntents'), undefined)
  collab.close()
}

{
  const { useYjsCollab, ProviderStub, queueItems } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('sync', true)
  const doc = collab.getDoc()
  doc.getMap('nodes').set('n1', { type: 'image', style: { width: '240px' } })
  args.nodes.value = [{ id: 'n1', type: 'image', style: { width: '240px' } }]
  assert.equal(collab.connected.value, true)
  assert.equal(collab.safeSend('node_update', { id: 'n1', patch: { style: { width: '360px' } } }), true)
  assert.equal(doc.getMap('nodes').get('n1').style.width, '360px')
  assert.deepEqual(queueItems.map((it) => it.type), [])
  collab.close()
}

{
  const { useYjsCollab, ProviderStub, queueItems } = loadCollabModule()
  const args = makeArgs()
  args.nodes.value = [{ id: 'n1', type: 'image', position: { x: 0, y: 0 } }]
  const collab = useYjsCollab(args)
  await collab.open()
  const doc = collab.getDoc()
  doc.getMap('nodes').set('n1', { type: 'image', position: { x: 0, y: 0 } })
  ProviderStub.last.emit('status', { status: 'connected' })

  assert.equal(collab.safeSend('node_move', { id: 'n1', x: 10, y: 20, immediate: true }), true)
  assert.equal(collab.synced.value, false)
  assert.deepEqual(queueItems.map((it) => it.type), [])
  assert.deepEqual(doc.getMap('nodes').get('n1').position, { x: 10, y: 20 })
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)

  assert.equal(
    collab.safeSend('node_add', {
      id: 'img-temp',
      node: { id: 'img-temp', type: 'image', data: { content: 'blob:http://localhost/image' } },
    }),
    false,
  )
  assert.equal(collab.getDoc().getMap('nodes').has('img-temp'), false)
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  args.nodes.value = [{ id: 'img-1', type: 'image', position: { x: 0, y: 0 }, data: { content: 'https://cdn.example.com/old.png' } }]
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  const doc = collab.getDoc()
  doc.getMap('nodes').set('img-1', { type: 'image', position: { x: 0, y: 0 }, data: { content: 'https://cdn.example.com/old.png' } })

  assert.equal(
    collab.safeSend('node_update', { id: 'img-1', patch: { data: { content: 'data:image/png;base64,abc' } } }),
    false,
  )
  assert.equal(doc.getMap('nodes').get('img-1').data.content, 'https://cdn.example.com/old.png')
  collab.close()
}

{
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  args.nodes.value = [{ id: 'text-1', type: 'text', position: { x: 0, y: 0 }, data: { content: '' } }]
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  ProviderStub.last.emit('sync', true)
  const doc = collab.getDoc()
  doc.getMap('nodes').set('text-1', { type: 'text', position: { x: 0, y: 0 }, data: { content: '' } })

  assert.equal(
    collab.safeSend('node_update', { id: 'text-1', patch: { data: { content: 'blob: 这个只是文本内容' } } }),
    true,
  )
  assert.equal(doc.getMap('nodes').get('text-1').data.content, 'blob: 这个只是文本内容')
  collab.close()
}
})().catch((err) => {
  console.error(err)
  process.exit(1)
})
