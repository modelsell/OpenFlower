require('esbuild-register/dist/node').register({
  target: 'es2020',
})

const assert = require('node:assert/strict')
const { recoverCanvasNodeVisibility, isBusinessHiddenCanvasNode } = require('./domVisibilityRecovery.ts')

function createNodeEl(visibility = 'hidden') {
  return {
    style: {},
    getBoundingClientRect() {
      return { width: 240, height: 160 }
    },
    _visibility: visibility,
  }
}

const getComputedStyle = (el) => ({ visibility: el._visibility })

{
  const el = createNodeEl('hidden')
  const recovered = recoverCanvasNodeVisibility({
    nodeEl: el,
    externalNode: { id: 'img_1', type: 'image', data: {} },
    flowNode: { id: 'img_1', type: 'image', data: {} },
    getComputedStyle,
  })
  assert.equal(recovered, true)
  assert.equal(el.style.visibility, 'visible')
}

{
  const el = createNodeEl('hidden')
  const recovered = recoverCanvasNodeVisibility({
    nodeEl: el,
    externalNode: { id: 'img_2', type: 'image', data: { ui: { isHidden: true } } },
    flowNode: { id: 'img_2', type: 'image', data: {} },
    getComputedStyle,
  })
  assert.equal(recovered, false)
  assert.equal(el.style.visibility, undefined)
}

assert.equal(isBusinessHiddenCanvasNode(null, null), true)
assert.equal(isBusinessHiddenCanvasNode({ id: 'img_3', data: {} }, { id: 'img_3', data: {} }), false)
