const { HocuspocusProvider } = require('@hocuspocus/provider')
const Y = require('yjs')

const url = process.env.HPC_URL || 'ws://127.0.0.1:9522/api/canvas/yjs'
const name = process.env.HPC_DOC || 'smoke_room'

const doc1 = new Y.Doc()
const doc2 = new Y.Doc()
const p1 = new HocuspocusProvider({ url, name, document: doc1 })
const p2 = new HocuspocusProvider({ url, name, document: doc2 })

const yNodes2 = doc2.getMap('nodes')
yNodes2.observe(() => { console.log('doc2_nodes_size', yNodes2.size) })

const tryWrite = () => {
  const yNodes1 = doc1.getMap('nodes')
  yNodes1.set('n1', { id: 'n1' })
  console.log('doc1_set_n1')
}
p1.on('synced', tryWrite)
p2.on('synced', () => console.log('doc2_synced'))

setTimeout(() => {
  console.log('final_doc2_nodes_size', yNodes2.size)
  try { p1.destroy() } catch {}
  try { p2.destroy() } catch {}
  process.exit(0)
}, 4000)