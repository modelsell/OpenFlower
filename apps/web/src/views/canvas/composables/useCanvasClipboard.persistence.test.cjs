const fs = require('fs')
const path = require('path')
const assert = require('assert')

const source = fs.readFileSync(path.join(__dirname, 'useCanvasClipboard.ts'), 'utf8')

assert(
  source.includes('canPersistStructuralOps?: () => boolean'),
  'clipboard should accept a structural persistence readiness guard'
)

assert(
  source.includes('function ensureStructuralPersistenceReady'),
  'clipboard should centralize structural persistence readiness checks'
)

const pasteSelectionStart = source.indexOf('async function pasteSelectionFromPayload')
const pasteSelectionAdd = source.indexOf('deps.addNodes([newNode])', pasteSelectionStart)
const pasteSelectionSend = source.indexOf("sendStructuralEvent('node_add'", pasteSelectionStart)
assert(pasteSelectionStart >= 0 && pasteSelectionSend >= 0 && pasteSelectionAdd >= 0, 'paste selection should send and add nodes')
assert(
  pasteSelectionSend < pasteSelectionAdd,
  'paste selection should persist node_add before adding nodes to local UI'
)

assert(
  source.includes("if (!ensureStructuralPersistenceReady('paste')) return"),
  'paste selection should stop before UI mutation when collab is not ready'
)

assert(
  source.includes("if (!sendStructuralEvent('node_add'"),
  'clipboard node_add paths should check safeSend return values'
)

console.log('canvas clipboard persistence regression passed')
