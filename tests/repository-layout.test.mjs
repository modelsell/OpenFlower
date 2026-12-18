import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { committableFiles } from '../scripts/lib/repository-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const apps = ['web', 'admin', 'api', 'landing'];
const governanceFiles = [
  'README.md',
  'README.en.md',
  'LICENSE',
  'LICENSE.en',
  'NOTICE',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CODE_OF_CONDUCT.md',
];

test('repository contains every application workspace', () => {
  for (const app of apps) {
    assert.ok(existsSync(join(root, 'apps', app)), `missing apps/${app}`);
  }
});

test('repository contains open-source governance files', () => {
  for (const file of governanceFiles) {
    assert.ok(existsSync(join(root, file)), `missing ${file}`);
  }
});

test('repository uses one root pnpm lockfile', () => {
  const locks = committableFiles(root).filter(name => name.endsWith('pnpm-lock.yaml'));
  assert.deepEqual(locks, ['pnpm-lock.yaml']);
});
