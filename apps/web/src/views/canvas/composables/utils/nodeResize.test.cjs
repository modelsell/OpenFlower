require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  buildResizeStylePatch,
  getResizeChangeId,
  isDimensionsChange,
  isOnlyActiveResizeChanges,
  isResizeCommit,
  isResizeInProgress,
  mergeDimensionStyle,
  resolveMediaLoadedSize,
} = require('./nodeResize.ts')

{
  const patch = buildResizeStylePatch({
    type: 'dimensions',
    dimensions: { width: 360.4, height: 239.6 },
  })

  assert.deepEqual(patch, { width: '360px', height: '240px' })
}

{
  assert.equal(buildResizeStylePatch({ type: 'dimensions', dimensions: { width: 0, height: 240 } }), null)
  assert.equal(buildResizeStylePatch({ type: 'dimensions', dimensions: { width: 240, height: -1 } }), null)
  assert.equal(buildResizeStylePatch({ type: 'dimensions', dimensions: { width: Number.NaN, height: 240 } }), null)
  assert.equal(buildResizeStylePatch({ type: 'position', dimensions: { width: 240, height: 240 } }), null)
}

{
  assert.equal(isResizeCommit({ type: 'dimensions', resizing: true }), false)
  assert.equal(isResizeCommit({ type: 'dimensions', resizing: false }), true)
  assert.equal(isResizeCommit({ type: 'dimensions' }), false)
  assert.equal(isResizeCommit({ type: 'position' }), false)
}

{
  assert.equal(isResizeInProgress({ type: 'dimensions', resizing: true }), true)
  assert.equal(isResizeInProgress({ type: 'dimensions', resizing: false }), false)
  assert.equal(isResizeInProgress({ type: 'position', resizing: true }), false)
}

{
  assert.equal(isDimensionsChange({ type: 'dimensions' }), true)
  assert.equal(isDimensionsChange({ type: 'position' }), false)
  assert.equal(getResizeChangeId({ id: 'node-1', type: 'dimensions' }), 'node-1')
  assert.equal(getResizeChangeId({ id: '', type: 'dimensions' }), null)
  assert.equal(getResizeChangeId({ id: 'node-1', type: 'position' }), null)
}

{
  assert.equal(isOnlyActiveResizeChanges([
    { id: 'node-1', type: 'dimensions', dimensions: { width: 100, height: 80 }, resizing: true },
    { id: 'node-2', type: 'dimensions', dimensions: { width: 120, height: 90 }, resizing: true },
  ]), true)
  assert.equal(isOnlyActiveResizeChanges([
    { id: 'node-1', type: 'dimensions', dimensions: { width: 100, height: 80 }, resizing: true },
    { id: 'node-1', type: 'dimensions', dimensions: { width: 100, height: 80 }, resizing: false },
  ]), false)
  assert.equal(isOnlyActiveResizeChanges([
    { id: 'node-1', type: 'dimensions', dimensions: { width: 100, height: 80 }, resizing: true },
    { id: 'node-1', type: 'position', position: { x: 1, y: 2 } },
  ]), false)
  assert.equal(isOnlyActiveResizeChanges([]), false)
}

{
  const style = mergeDimensionStyle(
    { width: '240px', height: '160px', zIndex: 7, background: 'white' },
    { width: '360px', height: '240px' },
  )

  assert.deepEqual(style, {
    width: '360px',
    height: '240px',
    zIndex: 7,
    background: 'white',
  })
}

{
  const result = resolveMediaLoadedSize({
    prevStyle: { width: '400px', height: '260px', zIndex: 3 },
    naturalWidth: 1600,
    naturalHeight: 900,
    measuredWidth: 240,
    fallbackWidth: 240,
    minHeight: 120,
  })

  assert.deepEqual(result, {
    style: { width: '400px', height: '260px', zIndex: 3 },
    height: 260,
    changed: false,
  })
}

{
  const result = resolveMediaLoadedSize({
    prevStyle: { width: '400px', zIndex: 3 },
    naturalWidth: 1600,
    naturalHeight: 900,
    measuredWidth: 240,
    fallbackWidth: 240,
    minHeight: 120,
  })

  assert.deepEqual(result, {
    style: { width: '400px', zIndex: 3, height: '225px' },
    height: 225,
    changed: true,
  })
}
