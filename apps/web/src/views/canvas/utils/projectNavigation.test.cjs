require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  DEFAULT_PROJECT_ID,
  findReturnProject,
  filterProjectCanvasOptions,
  getCanvasReturnProjectId,
  hasReturnProjectTarget,
} = require('./projectNavigation.ts')

assert.equal(DEFAULT_PROJECT_ID, 'default')

assert.equal(getCanvasReturnProjectId(null), 'default')
assert.equal(getCanvasReturnProjectId(undefined), 'default')
assert.equal(getCanvasReturnProjectId(0), 'default')
assert.equal(getCanvasReturnProjectId(42), '42')
assert.equal(getCanvasReturnProjectId('42'), '42')

assert.equal(hasReturnProjectTarget(null, null), false)
assert.equal(hasReturnProjectTarget('default', null), true)
assert.equal(hasReturnProjectTarget(null, '42'), true)
assert.equal(hasReturnProjectTarget(['42'], null), true)

const draft = { id: 'default', name: '我的草稿', isDefault: true }
const project = { id: 42, name: '项目 A' }
const projects = [draft, project]

assert.equal(findReturnProject(projects, 'default'), draft)
assert.equal(findReturnProject(projects, '42'), project)
assert.equal(findReturnProject(projects, 'missing'), null)

const canvases = [
  { canvasId: 'draft-1', title: '草稿 1', canvasProjectId: null },
  { canvasId: 'draft-2', title: '草稿 2' },
  { canvasId: 'project-a-1', title: '项目 A 1', canvasProjectId: 42 },
  { canvasId: 'project-a-2', title: '项目 A 2', canvasProjectId: '42' },
  { canvasId: 'project-b-1', title: '项目 B 1', canvasProjectId: 99 },
]

assert.deepEqual(
  filterProjectCanvasOptions(canvases, 42).map(item => item.canvasId),
  ['project-a-1', 'project-a-2'],
)

assert.deepEqual(
  filterProjectCanvasOptions(canvases, null).map(item => item.canvasId),
  ['draft-1', 'draft-2'],
)
