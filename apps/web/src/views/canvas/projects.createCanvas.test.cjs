const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'projects.vue'), 'utf8')

assert.equal(
  source.includes('const creatingCanvas = ref(false)'),
  true,
  'projects page should track canvas creation in-flight state',
)

assert.equal(
  source.includes('if (creatingCanvas.value) return'),
  true,
  'handleCreateCanvas should ignore duplicate clicks while creation is in flight',
)

assert.equal(
  source.includes('creatingCanvas.value = true'),
  true,
  'handleCreateCanvas should lock before calling fetchCanvasCreate',
)

assert.equal(
  source.includes('creatingCanvas.value = false'),
  true,
  'handleCreateCanvas should always release the in-flight lock',
)

assert.equal(
  source.includes(':aria-disabled="creatingCanvas"'),
  true,
  'create canvas card should expose disabled state while creating',
)

assert.equal(
  source.includes('creatingCanvas ?'),
  true,
  'create canvas card should render a visual disabled state while creating',
)
