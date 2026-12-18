import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('both README languages explain purpose, applications, startup, and license', () => {
  for (const path of ['README.md', 'README.en.md']) {
    const content = read(path);
    for (const phrase of ['OpenFlower', 'apps/web', 'apps/admin', 'apps/api', 'pnpm install', 'OF-NC-SA-1.0']) {
      assert.match(content, new RegExp(phrase.replaceAll('/', '\\/')), path);
    }
  }
});

test('governance documents explain contribution and vulnerability reporting', () => {
  assert.match(read('CONTRIBUTING.md'), /pull request/i);
  assert.match(read('SECURITY.md'), /privately|security advisory/i);
  assert.match(read('CODE_OF_CONDUCT.md'), /respectful/i);
});

test('development documentation warns against committing environment secrets', () => {
  const content = read('docs/development/environment.md');
  assert.match(content, /\.env\.example/);
  assert.match(content, /never commit|不得提交/i);
  assert.match(content, /Node\.js 24\.20\.0/);
});
