import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

const productSurfaces = [
  'apps/web/index.html',
  'apps/web/src/App.vue',
  'apps/web/src/layout/components/Nav.vue',
  'apps/web/src/layout/components/OpenFlowerTopNav.vue',
  'apps/web/src/layout/components/openFlowerTopNav.ts',
  'apps/web/src/locales/zh-CN.ts',
  'apps/admin/index.html',
  'apps/admin/src/settings.default.ts',
  'apps/admin/src/layouts/components/Tools/index.vue',
  'apps/admin/src/views/client/base.vue',
  'apps/landing/index.html',
];

test('user-facing product surfaces use the OpenFlower brand', () => {
  const forbiddenBrands = [
    /OpenMosaic/i,
    /AIGC[\s-]*AI/i,
    /RocKet[\s-]*AI/i,
    /Nine[\s-]*AI/i,
    /Fantastic[\s-]*admin/i,
    /chatgpt-web-midjourney-proxy/i,
  ];

  for (const path of productSurfaces) {
    const content = read(path);
    for (const pattern of forbiddenBrands) {
      assert.doesNotMatch(content, pattern, `${path} still contains ${pattern}`);
    }
  }
});

test('entry points and local navigation identify OpenFlower', () => {
  for (const path of ['apps/web/index.html', 'apps/admin/index.html', 'apps/landing/index.html']) {
    assert.match(read(path), /OpenFlower/);
  }

  const navigation = read('apps/web/src/layout/components/openFlowerTopNav.ts');
  assert.doesNotMatch(navigation, /modelsell\.com/i);
  assert.match(read('apps/web/src/layout/components/Nav.vue'), /href="\/home"/);
  assert.match(navigation, /resolveOpenFlowerTopNavItems/);
});
