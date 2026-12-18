import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { setupDevelopment } from '../scripts/setup-dev.mjs';

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'openflower-setup-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  for (const app of ['api', 'web', 'admin']) {
    mkdirSync(join(directory, 'apps', app), { recursive: true });
    cpSync(resolve(import.meta.dirname, `../apps/${app}/.env.example`), join(directory, 'apps', app, '.env.example'));
  }
  return directory;
}
const readEnvironment = root => Object.fromEntries(readFileSync(join(root, 'apps/api/.env'), 'utf8')
  .split('\n').filter(line => /^[A-Z_]+=/.test(line)).map(line => {
    const separator = line.indexOf('=');
    return [line.slice(0, separator), line.slice(separator + 1)];
  }));

test('creates private local configuration with distinct random credentials', t => {
  const root = fixture(t);
  const results = setupDevelopment(root);
  assert.ok(results.every(result => result.created));
  const env = readEnvironment(root);
  assert.equal(env.NODE_ENV, 'development');
  assert.equal(env.DB_SYNC, 'true');
  assert.equal(env.PORT, '9522');
  assert.equal(env.OPENFLOWER_BIND_HOST, '127.0.0.1');
  assert.equal(env.DB_PORT, '13306');
  assert.equal(env.REDIS_PORT, '16379');
  const secrets = ['JWT_SECRET', 'DB_PASS', 'DB_ROOT_PASSWORD', 'REDIS_PASSWORD', 'OPENFLOWER_ADMIN_PASSWORD'];
  for (const key of secrets) assert.ok(env[key].length >= 24);
  assert.ok(env.OPENFLOWER_ADMIN_PASSWORD.length <= 30, 'password must satisfy the login DTO');
  assert.equal(new Set(secrets.map(key => env[key])).size, secrets.length);
  assert.equal(Buffer.from(env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY, 'base64').length, 32);
  if (process.platform !== 'win32') {
    for (const result of results) assert.equal(statSync(join(root, result.path)).mode & 0o777, 0o600);
  }
  const other = fixture(t);
  setupDevelopment(other);
  assert.notEqual(readEnvironment(other).JWT_SECRET, env.JWT_SECRET);
});

test('admin login and password changes accept the generated password and match the API limits', t => {
  const root = fixture(t);
  setupDevelopment(root);
  const length = readEnvironment(root).OPENFLOWER_ADMIN_PASSWORD.length;
  const readView = name => readFileSync(resolve(import.meta.dirname, '../apps/admin/src/views', name), 'utf8');
  const login = readView('login.vue');
  const edit = readView('personal/edit.password.vue');
  for (const [view, field] of [[login, 'password'], [edit, 'password'], [edit, 'newpassword']]) {
    const rules = view.match(new RegExp('\\b' + field + ':\\s*\\[([^\\]]+)\\]'))?.[1];
    const limits = rules?.match(/min:\s*(\d+),\s*max:\s*(\d+)/);
    assert.ok(limits, 'missing length validation for ' + field);
    const [, min, max] = limits.map(Number);
    assert.ok(min <= length && length <= max, 'generated password rejected by ' + field);
    assert.deepEqual([min, max], [6, 30]);
  }
  assert.doesNotMatch(login, /testusername|loginForm\.value\.password\s*=/);
});

test('repeated setup preserves every existing configuration byte for byte', t => {
  const root = fixture(t);
  const api = join(root, 'apps/api/.env');
  writeFileSync(api, 'EXISTING_CONFIGURATION=keep\n');
  const results = setupDevelopment(root);
  assert.equal(results[0].created, false);
  assert.equal(readFileSync(api, 'utf8'), 'EXISTING_CONFIGURATION=keep\n');
  const before = results.map(result => readFileSync(join(root, result.path), 'utf8'));
  assert.ok(setupDevelopment(root).every(result => !result.created));
  assert.deepEqual(results.map(result => readFileSync(join(root, result.path), 'utf8')), before);
});
