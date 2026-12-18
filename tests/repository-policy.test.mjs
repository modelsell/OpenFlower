import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { inspectFile, inspectRepository } from '../scripts/lib/repository-policy.mjs';

test('rejects secret and generated paths while allowing source and exact templates', () => {
  for (const name of ['apps/api/.env', '.env.local', '.envrc', 'apps/api/.env.example.bak', 'build/release.json',
    '.local/receipt.json', 'output/receipt.json', 'apps/api/public/service_file/user.png',
    'apps/admin/admin-dist/index.html', 'apps/api/pnpm-lock.yaml', 'package-lock.json', 'full-database.sql']) {
    assert.ok(inspectFile(name, '').length, name);
  }
  for (const name of ['apps/web/.env.example', 'deploy/.env.deploy.example', 'pnpm-lock.yaml',
    'apps/api/scripts/audit-visitor-auth-bypass.sql', 'apps/api/src/config/database.ts']) {
    assert.deepEqual(inspectFile(name, ''), [], name);
  }
});

test('reports the filename without exposing a credential', () => {
  const value = 'sk-' + 'a'.repeat(32);
  const problems = inspectFile('example.ts', `const secret = '${value}'`);
  assert.equal(problems.length, 1);
  assert.ok(problems[0].includes('example.ts'));
  assert.ok(!problems[0].includes(value));
});

test('scans tracked ignored files and new files but skips missing and ignored untracked files', () => {
  const root = mkdtempSync(join(tmpdir(), 'openflower-policy-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
  try {
    git('init');
    writeFileSync(join(root, '.gitignore'), '.local/\n');
    mkdirSync(join(root, '.local'));
    writeFileSync(join(root, '.local/private.txt'), 'ignored');
    writeFileSync(join(root, 'deleted.ts'), '');
    git('add', 'deleted.ts');
    rmSync(join(root, 'deleted.ts'));
    assert.deepEqual(inspectRepository(root), []);
    git('add', '-f', '.local/private.txt');
    writeFileSync(join(root, '.env.local'), '');
    assert.equal(inspectRepository(root).length, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('keeps private uploads, credentials, and database archives out of Git and Docker', () => {
  const files = ['apps/api/private-media/recording.wav', 'uploads/invoice.png', 'id_rsa', 'apps/api/.envrc',
    'local.pfx', 'local.jks', 'apps/api/local.sqlite3', 'backup.sql.gz', 'deploy/dump.rdb'];
  const cwd = join(import.meta.dirname, '..');
  const ignored = execFileSync('git', ['check-ignore', '--no-index', '--', ...files], { cwd, encoding: 'utf8' });
  assert.deepEqual(ignored.trim().split('\n'), files);
  for (const file of files) assert.ok(inspectFile(file, '\0binary').length, file);
  const docker = readFileSync(join(cwd, '.dockerignore'), 'utf8').split('\n');
  for (const name of ['private-media', 'uploads', '*.key', '*.pfx', '*.sql.gz', 'id_rsa'])
    assert.ok(docker.includes('**/' + name), name);
});

test('only named templates with empty secret values are committable', () => {
  assert.ok(inspectFile('backup/.env.example', '').length);
  for (const key of ['JWT_SECRET', 'DB_PASS', 'MODELSELL_SSO_CLIENT_SECRET', 'OPENFLOWER_ADMIN_PASSWORD']) {
    assert.deepEqual(inspectFile('apps/api/.env.example', key + '=\nDB_USER=dev'), []);
    assert.ok(inspectFile('apps/api/.env.example', key + '=sample').length);
  }
});

test('reports embedded credentials and personal data by path only', () => {
  const fixtures = [
    'https://example.com/?token=' + 'x'.repeat(25),
    'ghp_' + 'x'.repeat(36),
    'postgres' + '://user:example@localhost/test',
    '//registry.example.com/:_authToken=' + 'x'.repeat(24),
    '/Users/' + 'example/work',
    'https://cdn.discordapp.com/attachments/' + '1234/file',
    JSON.stringify({ channel_id: '1'.repeat(18) }),
  ];
  for (const fixture of fixtures) {
    const issues = inspectFile('sample.ts', fixture);
    assert.ok(issues.length > 0);
    assert.ok(issues.every(issue => issue.endsWith(': sample.ts') && !issue.includes(fixture)));
  }
});

test('rejects hardcoded key declarations in application code without logging values', () => {
  const secret = 'x'.repeat(22);
  const path = 'apps/web/src/adapter.ts';
  assert.deepEqual(inspectFile(path, `const apiKey = '${secret}'`), [`hardcoded credential: ${path}`]);
  assert.deepEqual(inspectFile(path, 'const apiKey = request.getApiKey()'), []);
});
