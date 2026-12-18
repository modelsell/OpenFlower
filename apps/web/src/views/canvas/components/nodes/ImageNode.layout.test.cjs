const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'ImageNode.vue'), 'utf8')

const rootMatch = source.match(/<div\s+class="([^"]*group node-card[^"]*)"/)
assert.ok(rootMatch, 'ImageNode root node-card class should exist')

const rootClass = rootMatch[1]
assert.equal(rootClass.includes('hover:scale-'), false, 'ImageNode root must not scale on hover because it desyncs VueFlow resize frame')
assert.equal(rootClass.includes('transition-all'), false, 'ImageNode root must not transition width/height during resize')

const contentMatch = source.match(/<div\s+class="([^"]*node-content image[^"]*)"/)
assert.ok(contentMatch, 'ImageNode media content container should exist')

const contentClass = contentMatch[1].split(/\s+/)
assert.ok(contentClass.includes('w-full'), 'ImageNode media content should fill node width')
assert.ok(contentClass.includes('h-full'), 'ImageNode media content should fill node height')
