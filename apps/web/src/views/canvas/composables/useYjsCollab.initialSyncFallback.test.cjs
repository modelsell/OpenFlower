const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const Y = require('yjs')
const Vue = require('vue')

const ts = require(path.join(__dirname, '../../../../node_modules/typescript'))

const source = fs.readFileSync(path.join(__dirname, 'useYjsCollab.ts'), 'utf8')

assert.match(
  source,
  /import\s+\{\s*ref\s*,\s*shallowRef\s*\}\s+from\s+['"]vue['"]/,
  'collab should import shallowRef for external provider/doc instances',
)

assert.match(
  source,
  /const\s+providerRef\s*=\s*shallowRef<any>\(null\)/,
  'providerRef must use shallowRef so connected fallback can compare the raw provider identity',
)

assert.match(
  source,
  /const\s+docRef\s*=\s*shallowRef<Y\.Doc\s*\|\s*null>\(null\)/,
  'docRef should use shallowRef to avoid wrapping Y.Doc instances',
)

assert.match(
  source,
  /let\s+connectionSeq\s*=\s*0/,
  'collab should track a primitive connection sequence for stale callback guards',
)

assert.match(
  source,
  /const\s+openSeq\s*=\s*\+\+connectionSeq/,
  'open should capture the current connection sequence',
)

assert.match(
  source,
  /connectionSeq\s*===\s*openSeq/,
  'connected fallback should use the primitive connection sequence instead of provider object identity',
)

function loadCollabModule() {
  const file = path.join(__dirname, 'useYjsCollab.ts')
  const js = ts.transpileModule(source.replace(/\(import\.meta as any\)/g, 'importMeta'), {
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
    if (id === 'vue') return Vue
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
    if (id === './utils/canvasAuthorityUrl') {
      return { findTemporaryCanvasUrlInCollabPayload: () => null }
    }
    return require(id)
  }
  mod._compile(`const importMeta = { env: { VITE_GLOB_API_URL: 'http://localhost/api' } };\n${js}`, file)
  return { ...mod.exports, ProviderStub }
}

function makeArgs() {
  return {
    currentCanvasId: { value: 'canvas-empty' },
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
global.window.localStorage = { getItem() { return null } }

;(async () => {
  const { useYjsCollab, ProviderStub } = loadCollabModule()
  const args = makeArgs()
  const collab = useYjsCollab(args)
  await collab.open()
  ProviderStub.last.emit('status', { status: 'connected' })
  await new Promise((resolve) => setTimeout(resolve, 850))

  assert.equal(collab.connected.value, true)
  assert.equal(collab.synced.value, true)
  assert.equal(
    collab.safeSend('node_add', { id: 'n1', node: { id: 'n1', type: 'image' } }),
    true,
    'empty canvas should allow structural writes after connected fallback marks initial sync complete',
  )
  assert.equal(collab.getDoc().getMap('nodes').has('n1'), true)
  collab.close()

  console.log('useYjsCollab initial sync fallback regression passed')

  // ---- 残留缺陷回归：watchdog 超时不静默放弃，synced 不得永久卡 false ----
  // 原版 `if (retry > 2) return` 会让空画布 + 远端不发 synced 时 connected=true/synced=false 永久卡住，
  // 与已修复的 attachObservers ReferenceError 同款症状。要求改为持续 close/open 自恢复。
  assert.doesNotMatch(
    source,
    /if\s*\(\s*retry\s*>\s*2\s*\)\s*return/,
    'watchdog 不得在重试超限时静默 return 放弃，必须 close+open 自恢复或退避重试',
  )
  assert.match(
    source,
    // close 必须复位 syncRetryCount，避免跨连接累积让首轮 watchdog 即撞退避上限
    /syncRetryCount\s*=\s*0[\s\S]{0,80}synced\.value\s*=\s*false[\s\S]{0,20}connected\.value\s*=\s*false/,
    'close() should reset syncRetryCount so each fresh open starts from retry 0',
  )

  const args2 = makeArgs()
  args2.currentCanvasId.value = 'canvas-stuck'
  const collab2 = useYjsCollab(args2)
  await collab2.open()
  const firstProvider = ProviderStub.last
  assert.ok(firstProvider, 'first open should create a provider')
  // 触发 connected 但永不发 synced/sync，模拟远端握手中断
  firstProvider.emit('status', { status: 'connected' })
  // close() 应可见复位重试计数与状态，确保不再因跨连接累积卡死
  assert.equal(firstProvider === ProviderStub.last, true, 'before close stub identity stable')
  collab2.close()
  assert.equal(collab2.connected.value, false, 'close clears connected')
  assert.equal(collab2.synced.value, false, 'close clears synced')
  // 重新 open 应产出一个新 provider 实例，证明自恢复链路可用
  await new Promise((resolve) => setTimeout(resolve, 5))
  // 注意：上一段 setTimeout 重连是受 flag 控制的；这里不等待真实 5s watchdog，
  // 仅验证 close 后再 open 能拿到新 provider，链路未因 return 死锁
  await collab2.open()
  const secondProvider = ProviderStub.last
  assert.notEqual(firstProvider, secondProvider, 'reopen should produce a fresh provider')
  collab2.close()

  console.log('useYjsCollab watchdog self-recovery regression passed')
})().catch((err) => {
  console.error(err)
  process.exit(1)
})
