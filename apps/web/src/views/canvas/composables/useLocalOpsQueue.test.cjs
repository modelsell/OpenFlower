const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')

const ts = require(path.join(__dirname, '../../../../node_modules/typescript'))

function loadQueueModule() {
  const file = path.join(__dirname, 'useLocalOpsQueue.ts')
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

function installStorage() {
  const store = new Map()
  global.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  }
  return store
}

const { useLocalOpsQueue } = loadQueueModule()

{
  const store = installStorage()
  const now = Date.now()
  store.set('canvas_ops_c1', JSON.stringify([
    { ts: now - 1000, expiresAt: now + 1000, canvasId: 'c1', type: 'node_add', payload: { id: 'fresh', node: { id: 'fresh', type: 'image' } } },
    { ts: now - 1000, expiresAt: now + 1000, canvasId: 'c1', type: 'node_move', payload: { id: 'move' } },
    { ts: now - 600000, expiresAt: now - 1, canvasId: 'c1', type: 'node_update', payload: { id: 'expired' } },
    { ts: now - 1000, expiresAt: now + 1000, canvasId: 'c1', type: 'node_remove', payload: { id: 'danger' } },
  ]))
  const queue = useLocalOpsQueue({ value: 'c1' })
  queue.init()
  const replayed = []
  queue.drain((it) => replayed.push(it))
  assert.deepEqual(replayed.map((it) => it.payload.id), ['fresh'])
  assert.deepEqual(JSON.parse(store.get('canvas_ops_c1')), [])
}

{
  installStorage()
  const queue = useLocalOpsQueue({ value: 'c1' })
  for (let i = 0; i < 350; i++) queue.enqueue('node_add', { id: `n${i}`, node: { id: `n${i}`, type: 'image' } })
  assert.equal(queue.pending.value.length, 300)
  assert.equal(queue.pending.value[0].payload.id, 'n50')
  assert.equal(queue.pending.value[299].payload.id, 'n349')
  assert.ok(queue.pending.value.every((it) => it.expiresAt > it.ts))
}

{
  installStorage()
  const queue = useLocalOpsQueue({ value: 'c1' })
  queue.enqueue('node_move', { id: 'n1', x: 1, y: 1 })
  queue.enqueue('node_move', { id: 'n1', x: 2, y: 2 })
  queue.enqueue('node_move', { id: 'n1', x: 3, y: 3, immediate: true })
  assert.equal(queue.pending.value.length, 0)
}

{
  installStorage()
  const queue = useLocalOpsQueue({ value: 'c1' })
  assert.equal(queue.enqueue('canvas_clear', {}), false)
  assert.equal(queue.enqueue('edge_remove', { id: 'e1' }), false)
  assert.equal(queue.pending.value.length, 0)
}

{
  installStorage()
  const queue = useLocalOpsQueue({ value: 'c1' })
  assert.equal(queue.enqueue('node_update', { id: 'n1', patch: { data: { content: 'draft text' } } }), false)
  assert.equal(queue.enqueue('node_update', { id: 'n1', patch: { data: { isLoading: true, currentGenerationRunId: 'run-1' } }, durable: true }), true)
  assert.equal(queue.enqueue('node_add', { id: 'n2', node: { id: 'n2', type: 'image' } }), true)
  assert.deepEqual(queue.pending.value.map((it) => it.type), ['node_update', 'node_add'])
  assert.equal(queue.pending.value[0].payload.durable, true)
}
