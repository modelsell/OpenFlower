import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { licenseAssets } from '../scripts/lib/license-assets.mjs';
import { renderHome } from '../packages/ui/home/index.mjs';
import { homeCopy } from '../packages/ui/home/content.mjs';

const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

test('preserves the exact upstream and previous MIT notices', () => {
  const originals = [
    ['apps/admin/THIRD-PARTY-LICENSE', 'a2b4805d4a816dcc5e5c5c801f7ecf103780b96eba83db9b6b37a0a72cf900a7'],
    ['apps/web/THIRD-PARTY-LICENSE', 'ace2fdacb9efbd21127d3f69e2f3e72fd3797985165540ddcee037f8d77b45b5'],
    ['licenses/legacy/OpenFlower-MIT.txt', 'e7340a92472e5816a51ceaa3a20b0894cca22c0d35942da2049b4417b0717730'],
  ];
  for (const [path, digest] of originals) {
    assert.equal(createHash('sha256').update(read(path)).digest('hex'), digest, path);
  }
  assert.ok(read('NOTICE').includes(read('apps/admin/THIRD-PARTY-LICENSE')));
  assert.ok(read('NOTICE').includes(read('apps/web/THIRD-PARTY-LICENSE')));
});

test('includes both license languages and full notices in frontend artifacts', () => {
  const assets = [];
  licenseAssets().generateBundle.call({ emitFile: asset => assets.push(asset) });
  assert.deepEqual(assets.map(asset => asset.fileName), ['LICENSE.txt', 'LICENSE.en.txt', 'NOTICE.txt']);
  for (const asset of assets) assert.equal(asset.source, read(asset.fileName.replace('.txt', '')));
  const api = JSON.parse(read('apps/api/package.json'));
  assert.ok(api.files.includes('OpenFlower-LICENSE.txt'));
  assert.ok(api.files.includes('OpenFlower-LICENSE.en.txt'));
  assert.ok(api.files.includes('NOTICE'));
});

test('both homepage languages describe the current license without an MIT claim', () => {
  for (const language of ['zh-CN', 'en-US']) {
    const copy = JSON.stringify(homeCopy[language]);
    assert.match(copy, /OF-NC-SA-1\.0/);
    assert.doesNotMatch(copy, /\bMIT\b|\bopen-source\b/i);
  }
});

test('both homepage languages link to the public source without passing app referral data', () => {
  for (const language of ['zh-CN', 'en-US']) {
    const html = renderHome({ language });
    const anchor = html.match(/<a [^>]*href="https:\/\/github\.com\/modelsell\/OpenFlower"[^>]*>[^<]*/)?.[0];
    assert.ok(anchor?.includes(homeCopy[language].sourceLink));
    assert.match(anchor, /rel="noopener noreferrer"/);
    assert.doesNotMatch(anchor, /data-app-link/);
  }
});
