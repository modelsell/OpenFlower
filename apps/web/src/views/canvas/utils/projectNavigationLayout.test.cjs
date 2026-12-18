const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const repoRoot = path.resolve(__dirname, '../../../../..')
const layoutSource = fs.readFileSync(path.join(repoRoot, 'chat/src/layout/index.vue'), 'utf8')
const projectsSource = fs.readFileSync(path.join(repoRoot, 'chat/src/views/canvas/projects.vue'), 'utf8')
const navSource = fs.readFileSync(path.join(repoRoot, 'chat/src/layout/components/Nav.vue'), 'utf8')
const logoSource = fs.readFileSync(path.join(repoRoot, 'chat/src/components/lightDarkLogo.vue'), 'utf8')

assert.equal(
  layoutSource.includes('route.path !== "/projects"'),
  true,
  'layout top Nav should be disabled on /projects so the project page can own Logo behavior',
)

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
