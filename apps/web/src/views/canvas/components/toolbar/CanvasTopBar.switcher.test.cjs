const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'CanvasTopBar.vue'), 'utf8')

assert.equal(
  source.includes('canvasSwitcherItems'),
  true,
  'CanvasTopBar should accept canvasSwitcherItems for same-project canvas switching',
)

assert.equal(
  source.includes('canvasSwitcherLoading'),
  true,
  'CanvasTopBar should expose a loading state for the canvas switcher',
)

assert.equal(
  source.includes('currentCanvasId'),
  true,
  'CanvasTopBar should know the active canvas id for highlighting/disabled state',
)

assert.equal(
  source.includes('selectCanvas'),
  true,
  'CanvasTopBar should emit selectCanvas when a canvas is chosen',
)

assert.equal(
  source.includes('save-label'),
  false,
  'CanvasTopBar should hide the saved text label for this MVP',
)

assert.equal(
  source.includes('title-switcher-control'),
  true,
  'CanvasTopBar should integrate the canvas switcher into the title control',
)

assert.equal(
  source.includes('canvas-switcher-title'),
  false,
  'CanvasTopBar should not render a second copy of the current title inside the switcher trigger',
)
