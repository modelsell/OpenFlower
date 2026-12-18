const fs = require('fs')
const path = require('path')
const assert = require('assert')

const file = path.join(__dirname, 'useCanvasAssets.ts')
const source = fs.readFileSync(file, 'utf8')

function functionBody(name, nextName) {
  const start = source.indexOf(`async function ${name}(`)
  assert(start >= 0, `${name} should exist`)
  const end = source.indexOf(`\n  async function ${nextName}`, start)
  assert(end > start, `${name} should end before ${nextName}`)
  return source.slice(start, end)
}

const onDrop = functionBody('onDrop', 'onUploadImage')
assert(
  onDrop.indexOf('const nodeId = options.createNodeAt') > onDrop.indexOf('const cfg = await requestAliOssPolicy()'),
  'onDrop should upload before creating an authoritative canvas node',
)
assert(
  !onDrop.includes('URL.createObjectURL(file)'),
  'onDrop should not create blob URLs for authoritative canvas content',
)
assert(
  !onDrop.includes("safeSendCanvasCollabEvent('node_update', { id: nodeId, patch: { data: { isLoading: true"),
  'onDrop should not persist upload-in-progress state before a stable URL exists',
)

const onUploadImage = functionBody('onUploadImage', 'onImageSegment')
assert(
  !onUploadImage.includes('URL.createObjectURL(file)'),
  'onUploadImage should not write blob URLs when upload fails',
)
assert(
  !onUploadImage.includes("safeSendCanvasCollabEvent('node_update', { id, patch: { data: { isLoading: false, uploading: false } } })"),
  'onUploadImage should not persist upload cleanup state after a failed upload',
)

const onUploadVideo = functionBody('onUploadVideo', 'onUploadAudio')
assert(
  !onUploadVideo.includes('URL.createObjectURL(file)'),
  'onUploadVideo should not write blob URLs when upload fails',
)
assert(
  !onUploadVideo.includes("safeSendCanvasCollabEvent('node_update', { id, patch: { data: { isLoading: false, uploading: false } } })"),
  'onUploadVideo should not persist upload cleanup state after a failed upload',
)

const onUploadAudioStart = source.indexOf('async function onUploadAudio(')
assert(onUploadAudioStart >= 0, 'onUploadAudio should exist')
const onUploadAudioEnd = source.indexOf('\n  return {', onUploadAudioStart)
assert(onUploadAudioEnd > onUploadAudioStart, 'onUploadAudio should end before composable return')
const onUploadAudio = source.slice(onUploadAudioStart, onUploadAudioEnd)
assert(
  !onUploadAudio.includes('URL.createObjectURL(file)'),
  'onUploadAudio should not write blob URLs when upload fails',
)
assert(
  !onUploadAudio.includes("safeSendCanvasCollabEvent('node_update', { id, patch: { data: { isLoading: false, uploading: false } } })"),
  'onUploadAudio should not persist upload cleanup state after a failed upload',
)

console.log('canvas upload persistence tests passed')
