const fs = require('fs')
const path = require('path')
const assert = require('assert')

const indexSource = fs.readFileSync(path.join(__dirname, 'index.vue'), 'utf8')

assert(
  indexSource.includes("defineAsyncComponent(() => import('./components/overlays/CanvasSyncDebugPanel.vue'))"),
  'CanvasSyncDebugPanel should be async-loaded from canvas index'
)

assert(
  indexSource.includes("route.query?.debugSync") && indexSource.includes("localStorage.getItem('canvas-sync-debug')"),
  'sync debug panel should be gated by query param or localStorage'
)

assert(
  /<CanvasSyncDebugPanel[\s\S]*v-if="syncDebugVisible"/.test(indexSource),
  'sync debug panel should render only when syncDebugVisible is true'
)

const panelPath = path.join(__dirname, 'components/overlays/CanvasSyncDebugPanel.vue')
assert(fs.existsSync(panelPath), 'CanvasSyncDebugPanel.vue should exist')
const panelSource = fs.readFileSync(panelPath, 'utf8')

for (const label of ['UI', 'Local Yjs', 'Server observed', 'Snapshot', 'Pending', 'Failed', 'Quarantine']) {
  assert(panelSource.includes(label), `panel should display ${label}`)
}

for (const label of ['UI unique ids', 'UI unique pairs', 'Dup edge ids', 'Dup pairs']) {
  assert(panelSource.includes(label), `panel should display ${label}`)
}

assert(
  indexSource.includes('function getUiEdgeDiagnostics'),
  'canvas index should compute UI edge duplicate diagnostics'
)

assert(
  indexSource.includes('uiEdgeDiagnostics'),
  'sync debug state should expose UI edge duplicate diagnostics'
)

console.log('canvas sync debug panel regression passed')
