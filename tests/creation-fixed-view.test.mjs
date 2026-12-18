import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'

const root = resolve(import.meta.dirname, '..')
const read = path => readFileSync(resolve(root, path), 'utf8')

test('creation toolbar does not expose a result view selector', () => {
  const shell = read('apps/web/src/components/creation/CreationStudioShell.vue')

  assert.doesNotMatch(shell, /creation-density/)
  assert.doesNotMatch(shell, /update:density/)
  assert.doesNotMatch(shell, /结果列数/)
})

test('creation pages do not bind selectable density state', () => {
  const files = [
    'apps/web/src/components/common/WishSliderGirdCardLayout.vue',
    'apps/web/src/views/image/draw.vue',
    'apps/web/src/views/video/index.vue',
    'apps/web/src/views/aiModeling/index.vue',
  ]

  for (const file of files) {
    const source = read(file)
    assert.doesNotMatch(source, /v-model:density/, file)
    assert.doesNotMatch(source, /resultDensity/, file)
  }
})

test('creation result columns are fixed to four on desktop and one on mobile', () => {
  const source = read('apps/web/src/components/creation/creationStudio.ts')

  assert.match(source, /function creationGridColumns\(compact: boolean\)[\s\S]*?return compact \? 1 : 4/)
})
