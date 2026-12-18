const assert = require('node:assert/strict')
const test = require('node:test')
require('esbuild-register/dist/node').register({ target: 'es2020' })
const { createFakeProgress } = require('./useFakeProgress.ts')

test('invalid progress preserves the last value and never resurrects stopped tasks', () => {
  const progress = createFakeProgress({ onTick() {} })
  progress.start('node')
  try {
    assert.equal(progress.bump('node', 30), 30)
    for (const value of [NaN, Infinity, -1]) assert.equal(progress.bump('node', value), 30)
  } finally {
    progress.stop('node')
  }
  assert.equal(progress.bump('node', NaN), 0)
  assert.equal(progress.has('node'), false)
})
