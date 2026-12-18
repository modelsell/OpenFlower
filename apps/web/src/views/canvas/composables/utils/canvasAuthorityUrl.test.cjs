require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')

const {
  isTemporaryCanvasUrl,
  findTemporaryCanvasUrlInCollabPayload,
} = require('./canvasAuthorityUrl.ts')

assert.equal(isTemporaryCanvasUrl('blob:http://localhost/file'), true)
assert.equal(isTemporaryCanvasUrl('data:image/png;base64,abc'), true)
assert.equal(isTemporaryCanvasUrl('local-temp://image/1'), true)
assert.equal(isTemporaryCanvasUrl('https://cdn.example.com/image.png'), false)
assert.equal(isTemporaryCanvasUrl('普通文本内容'), false)

assert.equal(
  findTemporaryCanvasUrlInCollabPayload('node_add', {
    id: 'img-1',
    node: { id: 'img-1', type: 'image', data: { content: 'blob:http://localhost/image' } },
  })?.path,
  'node.data.content',
)

assert.equal(
  findTemporaryCanvasUrlInCollabPayload('node_update', {
    id: 'img-1',
    patch: { data: { contentImages: ['https://cdn.example.com/a.png', 'data:image/png;base64,abc'] } },
  })?.path,
  'patch.data.contentImages[1]',
)

assert.equal(
  findTemporaryCanvasUrlInCollabPayload('node_update', {
    id: 'video-1',
    patch: { data: { videoGenInfo: { referenceImages: ['blob:http://localhost/ref'] } } },
  })?.path,
  'patch.data.videoGenInfo.referenceImages[0]',
)

assert.equal(
  findTemporaryCanvasUrlInCollabPayload('node_update', {
    id: 'text-1',
    patch: { data: { content: 'blob: is just text in this text node' } },
  }),
  null,
)

console.log('canvas authority url tests passed')
