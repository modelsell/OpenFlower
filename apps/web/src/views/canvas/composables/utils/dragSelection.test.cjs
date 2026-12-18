require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { shouldCollapseSelectionOnNodeDragStart } = require('./dragSelection.ts')

{
  assert.equal(
    shouldCollapseSelectionOnNodeDragStart({
      nodeId: 'image-b',
      selectedIds: ['image-a', 'image-b'],
      lastPlainNodeClickId: 'image-b',
      explicitMultiSelectActive: false,
    }),
    true,
  )
}

{
  assert.equal(
    shouldCollapseSelectionOnNodeDragStart({
      nodeId: 'image-b',
      selectedIds: ['image-a', 'image-b'],
      lastPlainNodeClickId: null,
      explicitMultiSelectActive: false,
    }),
    false,
  )
}

{
  assert.equal(
    shouldCollapseSelectionOnNodeDragStart({
      nodeId: 'image-b',
      selectedIds: ['image-a', 'image-b'],
      lastPlainNodeClickId: 'image-a',
      explicitMultiSelectActive: false,
    }),
    false,
  )
}

{
  assert.equal(
    shouldCollapseSelectionOnNodeDragStart({
      nodeId: 'image-b',
      selectedIds: ['image-a', 'image-b'],
      lastPlainNodeClickId: 'image-b',
      explicitMultiSelectActive: true,
    }),
    false,
  )
}

{
  assert.equal(
    shouldCollapseSelectionOnNodeDragStart({
      nodeId: 'image-b',
      selectedIds: ['image-b'],
      lastPlainNodeClickId: 'image-b',
      explicitMultiSelectActive: false,
    }),
    false,
  )
}

const indexSource = fs.readFileSync(path.join(__dirname, '../../index.vue'), 'utf8')

assert.ok(
  indexSource.includes("import { shouldCollapseSelectionOnNodeDragStart } from './composables/utils/dragSelection'"),
  'canvas index should import the drag selection guard',
)

assert.ok(
  /onNodeDragStart\(\(\{ node \}\) => \{[\s\S]*shouldCollapseSelectionOnNodeDragStart[\s\S]*setCanvasSelection\(\[id\]\)/.test(indexSource),
  'node drag start should collapse stale plain-click multi-selection to the dragged node',
)

assert.ok(
  indexSource.includes("target?.closest?.('.vue-flow__node')") && indexSource.includes('clearPlainNodeClickSelection()'),
  'pane-originated mouse selections should clear the plain-click marker so box-selected nodes still drag together',
)

console.log('drag selection tests passed')
