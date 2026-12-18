const Y = require('yjs')

const doc = new Y.Doc()
const locks = doc.getMap('locks')
locks.set('n1', 'c1')
locks.set('n2', 'c2')
locks.set('n3', 'c1')

function cleanupByOnline(online) {
  const yLocks = doc.getMap('locks')
  yLocks.forEach((v, k) => { const owner = String(v || '') ; if (owner && !online[owner]) { try { yLocks.delete(k) } catch {} } })
}

function cleanupByCid(cid) {
  const yLocks = doc.getMap('locks')
  yLocks.forEach((v, k) => { if (String(v || '') === cid) { try { yLocks.delete(k) } catch {} } })
}

cleanupByOnline({ c1: 1 })
console.log('afterOnline', Array.from(locks.keys()))

cleanupByCid('c1')
console.log('afterDisconnect', Array.from(locks.keys()))
