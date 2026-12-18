require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  validateSeedanceReferenceAudios,
  normalizeSeedanceReferenceAudioMetas,
} = require('./seedanceReferenceAudio.ts')

const valid = [
  { url: 'https://cdn.example.com/a.mp3', duration: 5, size: 1024 * 1024, mimeType: 'audio/mpeg', name: 'a.mp3' },
  { url: 'https://cdn.example.com/b.wav', duration: 6, size: 2 * 1024 * 1024, mimeType: 'audio/wav', name: 'b.wav' },
]

assert.deepEqual(normalizeSeedanceReferenceAudioMetas([
  valid[0],
  { ...valid[0], name: 'duplicate.mp3' },
  valid[1],
]).map((item) => item.url), [
  'https://cdn.example.com/a.mp3',
  'https://cdn.example.com/b.wav',
])

assert.deepEqual(validateSeedanceReferenceAudios(valid, { hasVisualReference: true }), { ok: true, message: '' })

assert.equal(
  validateSeedanceReferenceAudios([{ ...valid[0], duration: 1.9 }], { hasVisualReference: true }).ok,
  false,
  'audio shorter than 2s should be rejected',
)

assert.equal(
  validateSeedanceReferenceAudios([{ ...valid[0], duration: 16 }], { hasVisualReference: true }).ok,
  false,
  'audio longer than 15s should be rejected',
)

assert.equal(
  validateSeedanceReferenceAudios([
    { ...valid[0], duration: 8 },
    { ...valid[1], duration: 8 },
  ], { hasVisualReference: true }).ok,
  false,
  'total audio duration over 15s should be rejected',
)

assert.equal(
  validateSeedanceReferenceAudios([{ ...valid[0], duration: undefined }], { hasVisualReference: true }).ok,
  false,
  'unknown duration should be rejected',
)

assert.equal(
  validateSeedanceReferenceAudios([{ ...valid[0], name: 'a.aac', mimeType: 'audio/aac' }], { hasVisualReference: true }).ok,
  false,
  'non mp3/wav audio should be rejected',
)

assert.equal(
  validateSeedanceReferenceAudios([{ ...valid[0], size: 16 * 1024 * 1024 }], { hasVisualReference: true }).ok,
  false,
  'audio over 15MB should be rejected',
)

assert.equal(
  validateSeedanceReferenceAudios([valid[0]], { hasVisualReference: false }).ok,
  false,
  'audio requires at least one visual reference',
)

console.log('seedance reference audio frontend tests passed')
