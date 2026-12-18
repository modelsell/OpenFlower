const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, 'useImageGen.ts'), 'utf8')

assert.ok(
  source.includes('params.catalogModel = String(mode || \'\')'),
  'canvas image requests should submit the selected catalog model like the image page',
)
assert.ok(
  source.includes('params.aspectRatio = scale') && source.includes('params.resolution = size'),
  'canvas image requests should submit catalog ratio and resolution fields',
)
assert.ok(
  source.includes('else if (validRefs.length) params.image = validRefs'),
  'unknown catalog image models should receive reference images through the standard image field',
)

console.log('image catalog request tests passed')
