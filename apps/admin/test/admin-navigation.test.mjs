import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

// Route modules contain lazy component imports; importing their metadata never loads a page.
function loadMetadata(path) {
  const source = readFileSync(new URL(`../src/router/${path}`, import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  new Function('exports', compiled)(exports)
  return exports
}

const modules = readdirSync(new URL('../src/router/modules/', import.meta.url))
  .filter(name => name.endsWith('.ts')).map(name => loadMetadata(`modules/${name}`).default)
const sections = JSON.parse(readFileSync(new URL('../src/router/navigation.config.json', import.meta.url), 'utf8'))
const { buildAdminNavigation } = loadMetadata('navigation.ts')
const layout = () => Promise.resolve({})
const routes = buildAdminNavigation(modules, sections, layout)
const visible = routes.filter(route => route.meta?.sidebar !== false)
const pages = visible.flatMap(route => route.children || [route])

test('every existing page keeps its path, route name and component exactly once', () => {
  const original = modules.flatMap(parent => parent.children?.length
    ? parent.children.map(child => ({ ...child, path: `${parent.path}/${child.path}` })) : [parent])
  assert.equal(pages.length, 64)
  assert.equal(new Set(pages.map(page => page.path)).size, original.length)
  assert.equal(new Set(routes.flatMap(route => [route.name, ...(route.children || []).map(child => child.name)])).size,
    routes.reduce((count, route) => count + 1 + (route.children?.length || 0), 0))
  for (const page of original) {
    const current = pages.find(item => item.path === page.path)
    assert.ok(current, page.path)
    assert.equal(current.name, page.name)
    assert.equal(current.component, page.component)
  }
})

test('retired WeChat identity settings are absent and the merchant payment page remains available', () => {
  assert.equal(pages.some(page => page.path === '/login/wechat' || page.name === 'systemMenuWechat'), false)
  assert.ok(pages.some(page => page.path === '/pay/wechat' && page.meta.title === '微信支付'))
})

test('category bookmarks and the old SSO alias still resolve to retained pages', () => {
  for (const parent of modules.filter(route => route.children?.length && route.path !== '/login')) {
    const legacy = routes.find(route => route.path === parent.path)
    assert.equal(legacy.meta.sidebar, false)
    assert.equal(legacy.redirect, parent.redirect)
    assert.ok(pages.some(page => page.path === legacy.redirect))
  }
  const sso = pages.find(page => page.path === '/openflower/proxy-sites')
  assert.ok(sso.alias.includes('/openmosaic/proxy-sites'))
  assert.equal(sso.meta.activeMenu, '/openflower/proxy-sites')
  assert.equal(routes.some(route => route.path === '/login'), false)
})

test('regrouping preserves inherited permissions and rejects missing or duplicate page assignments', () => {
  const restricted = [{ path: '/old', meta: { auth: 'owner' }, redirect: '/old/page', children: [
    { path: 'page', name: 'page', component: layout, meta: { auth: 'reader' } },
  ] }]
  const section = [{ title: 'Group', groups: [{ key: 'group', title: 'Group', icon: '', items: [{ path: '/old/page', title: 'Page' }] }] }]
  assert.equal(buildAdminNavigation(restricted, section, layout)[0].children[0].meta.auth, 'owner')
  assert.throws(() => buildAdminNavigation(restricted, [], layout), /missing/)
  assert.throws(() => buildAdminNavigation(restricted, [...section, ...section], layout), /Invalid/)
})

test('admin logo and favicon are the same assets used by the frontend', () => {
  const logo = readFileSync(new URL('../../web/public/logo.svg', import.meta.url))
  for (const path of [
    '../src/assets/images/logo.svg',
    '../src/assets/icons/menu-logo.svg',
    '../public/logo.svg',
    '../public/favicon.svg',
    '../../web/public/favicon.svg',
    '../../landing/logo.svg',
  ]) {
    assert.deepEqual(readFileSync(new URL(path, import.meta.url)), logo, path)
  }
})
