const assert = require('node:assert/strict')
const test = require('node:test')
require('esbuild-register/dist/node').register({ target: 'es2020' })
const { historyKey, historyTaskTarget, isRunning } = require('./historyTask.ts')

test('history keeps image tasks with colliding database IDs separate', () => {
  const image = { type: 'image', id: '42', dbId: '42' }
  const pic = { ...image, processor: 'pic' }
  const process = { ...image, processor: 'process' }
  assert.equal(new Set([image, pic, process].map(historyKey)).size, 3)
  assert.deepEqual(historyTaskTarget(image), { category: 'image', id: 42 })
  assert.deepEqual(historyTaskTarget(pic), { category: 'pic', id: 42 })
  assert.deepEqual(historyTaskTarget(process), { category: 'process', id: 42 })
  for (const dbId of [undefined, 0, -1, 'abc', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(historyTaskTarget({ ...pic, dbId }), null)
  }
})

test('history interprets progress in the provider status vocabulary', () => {
  const base = { type: 'image', id: 42 }
  assert.equal(isRunning({ ...base, status: 1 }), true)
  assert.equal(isRunning({ ...base, processor: 'pic', status: 0 }), true)
  assert.equal(isRunning({ ...base, processor: 'pic', status: 1 }), false)
  assert.equal(isRunning({ ...base, processor: 'pic', status: 3 }), false)
  assert.equal(isRunning({ ...base, processor: 'process', status: 'starting' }), true)
  assert.equal(isRunning({ ...base, processor: 'process', status: 'failed' }), false)
})
