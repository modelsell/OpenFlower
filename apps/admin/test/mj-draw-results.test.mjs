import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const drawViewPath = new URL('../src/views/mjDraw/draw.vue', import.meta.url)

test('MJ 绘图后台使用有效原图地址并兼容单图和多图结果', async () => {
  const source = await readFile(drawViewPath, 'utf8')

  assert.doesNotMatch(source, /cosUrl\s*\+\s*['"]x-oss-process=/)
  assert.match(source, /row\.imageUrls\?\.forEach/)
  assert.match(source, /row\.fileInfo\?\.images\?\.forEach/)
  assert.match(source, /append\(row\.originUrl\)/)
  assert.match(source, /:src="image\.url"/)
  assert.match(source, /:preview-src-list="getPreviewUrls\(row\.resultImages\)"/)
})
