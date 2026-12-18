const { sanitizeNodePayload } = require('../src/views/canvas/composables/utils/sanitize')

function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b) }

const a = sanitizeNodePayload({ position: [10, 20], style: { width: 100, height: 50 }, data: { x: 1 } })
const b = { position: { x: 10, y: 20 }, style: { width: '100px', height: '50px' }, data: { x: 1 } }
const c = sanitizeNodePayload({ position: { x: 7, y: 9 }, style: { width: '40%', height: 'auto' } })
const d = { position: { x: 7, y: 9 }, style: { width: '40%', height: 'auto' } }

if (!eq(a.position, b.position)) throw new Error('position array to object failed')
if (!eq(a.style, b.style)) throw new Error('style number to px failed')
if (!eq(a.data, b.data)) throw new Error('data merge failed')
if (!eq(c.position, d.position)) throw new Error('position object failed')
if (!eq(c.style, d.style)) throw new Error('style passthrough failed')
console.log('sanitize tests passed')
