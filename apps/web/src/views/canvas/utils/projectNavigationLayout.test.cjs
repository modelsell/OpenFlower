const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const srcRoot = path.resolve(__dirname, '../../..')
const layoutSource = fs.readFileSync(path.join(srcRoot, 'layout/index.vue'), 'utf8')
const projectsSource = fs.readFileSync(path.join(srcRoot, 'views/canvas/projects.vue'), 'utf8')
const navSource = fs.readFileSync(path.join(srcRoot, 'layout/components/Nav.vue'), 'utf8')
const logoSource = fs.readFileSync(path.join(srcRoot, 'components/lightDarkLogo.vue'), 'utf8')

require('esbuild-register/dist/node').register({ target: 'es2020' })
const { resolveLayoutHeaderMode } = require(path.join(srcRoot, 'layout/headerVisibility.ts'))

assert(layoutSource.includes('resolveLayoutHeaderMode(route.path, authStore.isEmbeddedAuthorizedLogin)'))
assert(layoutSource.includes("headerMode.value === 'navigation'"))
assert(layoutSource.includes('<Nav v-if="showTopNav"'))
assert.equal(resolveLayoutHeaderMode('/projects'), 'navigation', 'ordinary project visits use the shared top Nav')
assert.equal(resolveLayoutHeaderMode('/projects', true), 'page', 'embedded projects own their toolbar without the top Nav')
assert.equal(projectsSource.includes('<Nav'), false, 'projects should never render a second Nav')
assert(projectsSource.includes('<UserInfo v-if="authStore.isEmbeddedAuthorizedLogin" show-user account-only'))

assert.equal(
  projectsSource.includes('const showLocalNav = computed(() => String(authStore.globalConfig?.LogoSiderBarStatus) !== \'0\')'),
  false,
  'projects page Nav should not be hidden by LogoSiderBarStatus',
)

assert.equal(
  logoSource.includes('disableLink?: boolean'),
  true,
  'lightDarkLogo should support disabling its internal RouterLink',
)

assert.equal(
  navSource.includes('<lightDarkLogo disable-link'),
  true,
  'Nav should disable lightDarkLogo internal RouterLink and own Logo navigation itself',
)
