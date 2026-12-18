const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Y = require('yjs')

{
  const server = new Y.Doc()
  const serverNodes = server.getMap('nodes')
  serverNodes.set('generated-node', {
    type: 'image',
    position: { x: 320, y: 120 },
    data: { title: 'generated' },
  })

  const staleClient = new Y.Doc()
  Y.applyUpdate(staleClient, Y.encodeStateAsUpdate(server))
  staleClient.getMap('nodes').delete('generated-node')

  Y.applyUpdate(server, Y.encodeStateAsUpdate(staleClient))

  assert.equal(serverNodes.has('generated-node'), false)
}

{
  const source = fs.readFileSync(path.join(__dirname, 'useYjsCollab.ts'), 'utf8')

  assert.equal(
    /from\s+['"]y-indexeddb['"]|require\(\s*['"]y-indexeddb['"]\s*\)/.test(source),
    false,
    'canvas collaboration must not import y-indexeddb; stale local Yjs state can delete or move authoritative server nodes',
  )
  assert.equal(
    /new\s+IndexeddbPersistence\s*\(/.test(source),
    false,
    'canvas collaboration must not instantiate IndexeddbPersistence for the authoritative canvas document',
  )
  assert.match(
    source,
    /function\s+legacyIndexedDbNamesForCanvas\s*\(/,
    'canvas collaboration should define a precise legacy IndexedDB cleanup name builder',
  )
  assert.match(
    source,
    /\[\s*cid\s*,\s*`yjs-\$\{cid\}`\s*,\s*`y-indexeddb-\$\{cid\}`\s*\]/,
    'legacy cleanup must only target exact DB names for the current canvasId',
  )
}
