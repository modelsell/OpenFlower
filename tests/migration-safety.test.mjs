import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { inspectRepository } from '../scripts/lib/repository-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const expectedPackages = new Map([
  ['web', '@openflower/web'],
  ['admin', '@openflower/admin'],
  ['api', '@openflower/api'],
  ['landing', '@openflower/landing'],
]);

test('migrated applications contain source and scoped package metadata', () => {
  for (const [app, name] of expectedPackages) {
    const packagePath = join(root, 'apps', app, 'package.json');
    assert.ok(existsSync(packagePath), `missing apps/${app}/package.json`);
    assert.equal(JSON.parse(readFileSync(packagePath, 'utf8')).name, name);
  }
  for (const app of ['web', 'admin', 'api']) {
    assert.ok(existsSync(join(root, 'apps', app, 'src')), `missing apps/${app}/src`);
  }
});

test('desktop and Electron runtimes are excluded from the active repository', () => {
  assert.ok(!existsSync(join(root, 'apps', 'desktop')));
  assert.ok(!existsSync(join(root, 'apps', 'web', 'electron')));
});

test('migration excludes runtime secrets, dumps, nested locks, and private markers', () => {
  assert.deepEqual(inspectRepository(root), []);
});
