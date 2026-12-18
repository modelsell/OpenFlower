import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8')

test('avatar menu exposes both execution modes and keeps the current mode beside the avatar', () => {
  const source = read('apps/web/src/layout/components/UserInfo.vue')

  assert.match(source, /header-mode-badge/)
  assert.match(source, /自有KEY/)
  assert.doesNotMatch(source, /Modelsell KEY/)
  assert.match(source, /平台订阅/)
  assert.match(source, /selectExecutionMode\('modelsell_key'\)/)
  assert.match(source, /selectExecutionMode\('platform_subscription'\)/)
})

test('the mode route uses the authenticated account and platform image requests are not forced through BYOK', () => {
  const controller = read('apps/api/src/modules/modelsell/modelsell.controller.ts')
  const queue = read('apps/api/src/modules/queue/queue.service.ts')

  assert.match(controller, /@Post\('mode'\)/)
  assert.match(controller, /return this\.credentialService\.setExecutionMode\(Number\(req\.user\.id\), body\.mode\)/)
  assert.doesNotMatch(queue, /if \(body\.catalogModel\) \{\s*this\.modelsellJobRunner\.assertCurrentCredential\(\)/)
})

test('platform subscription mode does not trigger the chat BYOK setup gate', () => {
  const chat = read('apps/web/src/views/chat/chatBase.vue')

  assert.match(chat, /modelsellStatus\.executionMode === 'platform_subscription'/)
})

test('platform subscription hides credential fields and user-facing entries use the model settings name', () => {
  const settings = read('apps/web/src/components/common/Setting/Modelsell.vue')
  const userInfo = read('apps/web/src/layout/components/UserInfo.vue')
  const userCenter = read('apps/web/src/views/userCenter/index.vue')

  assert.match(settings, /v-if="showCredentialConfig" class="modelsell-card"/)
  assert.match(settings, /v-if="showCredentialConfig" class="modelsell-actions"/)
  assert.match(settings, /当前使用平台订阅模式/)
  assert.match(settings, /自有KEY/)
  assert.doesNotMatch(settings, /Modelsell\s+(?:API\s+)?KEY/i)
  assert.doesNotMatch(userInfo, /Modelsell 模型配置/)
  assert.match(userInfo, />模型配置</)
  assert.match(userCenter, /title: "模型配置"/)
})

test('API mode hides account platform controls while top navigation follows admin configuration', () => {
  const userInfo = read('apps/web/src/layout/components/UserInfo.vue')
  const userCenter = read('apps/web/src/views/userCenter/index.vue')
  const topNav = read('apps/web/src/layout/components/OpenFlowerTopNav.vue')
  const nav = read('apps/web/src/layout/components/Nav.vue')

  assert.match(userInfo, /platformOnly: true/)
  assert.match(userInfo, /v-if="isPlatformMode"/)
  assert.match(userInfo, /if \(isApiMode\.value\) return/)
  assert.match(userCenter, /show: !isApiMode\.value && globalConfig\.value\.packageStatus/)
  assert.match(userCenter, /show: !isApiMode\.value && globalConfig\.value\.signInStatus/)
  assert.match(nav, /fetchQueryMenuAPI\(\{ menuPlatform: 2 \}\)/)
  assert.doesNotMatch(topNav, /platformOnly|showPlatformFeatures/)
})
