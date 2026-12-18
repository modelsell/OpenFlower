require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  hasMeaningfulVideoGenInfoChange,
  normalizeVideoGenInfoForCompare,
} = require('./videoGenInfo.ts')

{
  const prev = {
    prompt: 'cat',
    mode: 'seedance-2.0-fast',
    seconds: 15,
    referenceImages: ['a.png'],
    time: 100,
  }
  const next = {
    prompt: 'cat',
    mode: 'seedance-2.0-fast',
    seconds: 15,
    referenceImages: ['a.png'],
    time: 200,
  }

  assert.deepEqual(normalizeVideoGenInfoForCompare(prev), {
    mode: 'seedance-2.0-fast',
    prompt: 'cat',
    referenceImages: ['a.png'],
    seconds: 15,
  })
  assert.equal(hasMeaningfulVideoGenInfoChange(prev, next), false)
}

{
  assert.equal(hasMeaningfulVideoGenInfoChange(
    { prompt: 'cat', mode: 'seedance-2.0-fast', seconds: 15, time: 100 },
    { prompt: 'dog', mode: 'seedance-2.0-fast', seconds: 15, time: 200 },
  ), true)
}

{
  assert.equal(hasMeaningfulVideoGenInfoChange(
    { prompt: 'cat', referenceImages: ['a.png'], time: 100 },
    { prompt: 'cat', referenceImages: ['a.png', 'b.png'], time: 200 },
  ), true)
}
