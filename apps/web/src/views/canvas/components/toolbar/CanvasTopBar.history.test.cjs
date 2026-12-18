const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'CanvasTopBar.vue'), 'utf8')

assert.equal(
  source.includes("emit('open-history')"),
  false,
  'CanvasTopBar should not expose the canvas snapshot restore entry',
)

assert.equal(
  source.includes('title-history-button'),
  false,
  'CanvasTopBar should not render the snapshot history button',
)
