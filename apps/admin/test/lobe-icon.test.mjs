import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const component = readFileSync(new URL('../src/views/function/components/modelDisplay/ModelDisplayConfig.vue', import.meta.url), 'utf8')

test('image and video model display config accept LobeHub identifiers', () => {
  assert.match(component, /ByteDance\.Color/)
  assert.match(component, /Minimax\.Color/)
  assert.match(component, /Kling\.Color/)
  assert.match(component, /isLobeIconIdentifier/)
  assert.match(component, /resolveLobeIconUrl/)
  /* label 在 chat 场景下是「模型图标（选填）」，其余场景才是「LobeHub 图标」，此处只断言后者存在 */
  assert.match(component, /<el-form-item[^>]*LobeHub 图标/)
  assert.match(component, /图标标识格式错误/)
  assert.doesNotMatch(component, /ImageUpload/)
})
