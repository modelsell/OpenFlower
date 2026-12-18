require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  buildNodeUpdateValueForCollab,
} = require('./useYjsCollab.ts')

{
  const result = buildNodeUpdateValueForCollab({
    id: 'missing',
    prev: undefined,
    localNode: undefined,
    patch: { data: { content: 'result-url' } },
    recentLocalMove: null,
  })

  assert.equal(result, null)
}

{
  const result = buildNodeUpdateValueForCollab({
    id: 'local-image',
    prev: undefined,
    localNode: { id: 'local-image', type: 'image', position: { x: 10, y: 20 }, style: { width: '240px' }, data: { title: '生成图片' } },
    patch: { data: { content: 'result-url' } },
    recentLocalMove: null,
  })

  assert.equal(result.type, 'image')
  assert.deepEqual(result.position, { x: 10, y: 20 })
  assert.equal(result.data.title, '生成图片')
  assert.equal(result.data.content, 'result-url')
}

{
  const result = buildNodeUpdateValueForCollab({
    id: 'repair-image',
    prev: { data: { stale: true } },
    localNode: { id: 'repair-image', type: 'image', position: { x: 5, y: 6 }, style: { width: '240px' }, data: { title: '本地完整节点' } },
    patch: { data: { content: 'result-url' } },
    recentLocalMove: null,
  })

  assert.equal(result.type, 'image')
  assert.deepEqual(result.position, { x: 5, y: 6 })
  assert.equal(result.data.title, '本地完整节点')
  assert.equal(result.data.content, 'result-url')
}

{
  const result = buildNodeUpdateValueForCollab({
    id: 'remote-image',
    prev: { type: 'image', position: { x: 1, y: 2 }, style: { width: '240px' }, data: { title: '远端节点', imgGenInfo: { prompt: 'cat' } } },
    localNode: undefined,
    patch: { data: { content: 'result-url', imgGenInfo: { mode: 'flux' } } },
    recentLocalMove: null,
  })

  assert.equal(result.type, 'image')
  assert.deepEqual(result.position, { x: 1, y: 2 })
  assert.equal(result.data.title, '远端节点')
  assert.equal(result.data.content, 'result-url')
  assert.deepEqual(result.data.imgGenInfo, { prompt: 'cat', mode: 'flux' })
}

{
  const result = buildNodeUpdateValueForCollab({
    id: 'moving-image',
    prev: { type: 'image', position: { x: 1, y: 2 }, style: { width: '240px' }, data: {} },
    localNode: undefined,
    patch: { position: { x: 10, y: 20 }, data: { content: 'result-url' } },
    recentLocalMove: { x: 99, y: 88 },
  })

  assert.equal(result.type, 'image')
  assert.deepEqual(result.position, { x: 99, y: 88 })
  assert.equal(result.data.content, 'result-url')
}

{
  const result = buildNodeUpdateValueForCollab({
    id: 'style-image',
    prev: {
      type: 'image',
      position: { x: 1, y: 2 },
      style: { width: '240px', height: '160px', zIndex: 9 },
      data: { title: '远端节点', imgGenInfo: { prompt: 'cat' } },
    },
    localNode: undefined,
    patch: { style: { width: '360px', height: '240px' } },
    recentLocalMove: null,
  })

  assert.equal(result.type, 'image')
  assert.deepEqual(result.position, { x: 1, y: 2 })
  assert.deepEqual(result.data, { title: '远端节点', imgGenInfo: { prompt: 'cat' } })
  assert.deepEqual(result.style, { width: '360px', height: '240px', zIndex: 9 })
}

{
  const result = buildNodeUpdateValueForCollab({
    id: 'style-video',
    prev: {
      type: 'video',
      position: { x: 3, y: 4 },
      style: { width: '240px', height: '135px', zIndex: 5 },
      data: { title: '生成视频', videoGenInfo: { prompt: 'clip' } },
    },
    localNode: undefined,
    patch: { style: { width: '420px', height: '260px' } },
    recentLocalMove: null,
  })

  assert.equal(result.type, 'video')
  assert.deepEqual(result.position, { x: 3, y: 4 })
  assert.deepEqual(result.data, { title: '生成视频', videoGenInfo: { prompt: 'clip' } })
  assert.deepEqual(result.style, { width: '420px', height: '260px', zIndex: 5 })
}
