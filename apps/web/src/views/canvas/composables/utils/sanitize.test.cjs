require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const { sanitizeNodes } = require('./sanitize.ts')

{
  const nodes = sanitizeNodes([
    { id: 'valid-image', type: 'image', position: { x: 1, y: 2 }, data: {} },
    { id: 'blank-type', type: '', data: { content: 'https://cdn.example.com/result.png' } },
    { id: 'missing-type', data: { content: 'orphan text' } },
    { id: 'unknown-type', type: 'shape', data: {} },
  ])

  assert.deepEqual(nodes.map((node) => node.id), ['valid-image', 'blank-type', 'missing-type', 'unknown-type'])
  assert.equal(nodes[0].type, 'image')
  assert.equal(nodes[1].type, 'image')
  assert.equal(nodes[2].type, 'text')
  assert.equal(nodes[3].type, 'text')
  assert.equal(nodes[2].data.content, 'orphan text')
}

{
  const nodes = sanitizeNodes([
    {
      id: 'sized-text',
      type: 'text',
      position: { x: 0, y: 0 },
      style: { width: 360, height: 240, zIndex: 8 },
      data: { content: 'hello' },
    },
  ])

  assert.equal(nodes[0].style.width, '360px')
  assert.equal(nodes[0].style.height, '240px')
  assert.equal(nodes[0].style.zIndex, 8)
}

{
  const nodes = sanitizeNodes([
    {
      id: 'bad-dimensions-image',
      type: 'image',
      position: { x: 0, y: 0 },
      style: { width: '240px', height: '180px' },
      dimensions: { width: 0, height: 0 },
      data: { content: '' },
    },
  ])

  assert.equal(nodes[0].dimensions, undefined)
  assert.equal(nodes[0].style.width, '240px')
  assert.equal(nodes[0].style.height, '180px')
}
