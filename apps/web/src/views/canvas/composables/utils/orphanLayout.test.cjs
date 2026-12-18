require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const { pickNonOverlappingCanvasPosition } = require('./orphanLayout.ts')

{
  const first = pickNonOverlappingCanvasPosition({ base: { x: 100, y: 100 }, existing: [] })
  const second = pickNonOverlappingCanvasPosition({
    base: { x: 100, y: 100 },
    existing: [{ position: first }],
  })

  assert.deepEqual(first, { x: 100, y: 100 })
  assert.notDeepEqual(second, first)
  assert.deepEqual(second, { x: 380, y: 100 })
}
