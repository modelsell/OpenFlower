import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { setupDevelopment } from './setup-dev.mjs';

// A real application smoke test against disposable, loopback-only data services.
// Never reads a project .env or connects to existing MySQL/Redis instances.
const root = resolve(import.meta.dirname, '..');
await import('./check-runtime.mjs');
if (process.exitCode) process.exit(process.exitCode);
const require = createRequire(join(root, 'apps/api/package.json'));
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const id = `openflower-smoke-${process.pid}`;
const directory = mkdtempSync(join(tmpdir(), id));
const composeEnvPath = join(directory, 'apps/api/.env');
const dockerEnvironment = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_CONFIG']
  .filter(key => process.env[key] !== undefined).map(key => [key, process.env[key]]));
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', env: dockerEnvironment, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const compose = (...args) => docker('compose', '--project-name', id, '--env-file', composeEnvPath, '-f', join(root, 'deploy/compose.dev.yml'), ...args);
let composeStarted = false;
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
let application;
let log = '';

async function waitFor(check, description) {
  for (let attempt = 0; attempt < 120; attempt++) {
    try { if (await check()) return; } catch {}
    if (application?.exitCode != null) throw new Error(`API exited during ${description}`);
    await delay(500);
  }
  throw new Error(`Timed out: ${description}`);
}
async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
try {
  // Exercise the documented setup/Compose flow with new files, unique project
  // names, random ports and private disposable volumes, never the user's .env.
  for (const app of ['api', 'web', 'admin']) {
    mkdirSync(join(directory, 'apps', app), { recursive: true });
    cpSync(join(root, 'apps', app, '.env.example'), join(directory, 'apps', app, '.env.example'));
  }
  setupDevelopment(directory);
  const config = require('dotenv').parse(readFileSync(composeEnvPath));
  config.DB_PORT = '0';
  config.REDIS_PORT = '0';
  config.DB_DATABASE = 'openflower_smoke';
  writeFileSync(composeEnvPath, Object.entries(config).map(([key, value]) => `${key}=${value}`).join('\n'));
  composeStarted = true;
  compose('up', '-d', '--wait', '--wait-timeout', '60');
  const dbPort = Number(compose('port', 'mysql', '3306').split(':').at(-1));
  const redisPort = Number(compose('port', 'redis', '6379').split(':').at(-1));
  const redis = (...args) => compose('exec', '-T', 'redis', 'redis-cli', ...args);
  // The image briefly starts a socket-only initialization server. Wait for the
  // final TCP server, otherwise the API can hit its shutdown between phases.
  await waitFor(async () => {
    const connection = await mysql.createConnection({ host: '127.0.0.1', port: dbPort, user: config.DB_USER, password: config.DB_PASS, database: config.DB_DATABASE, connectTimeout: 1000 });
    try { await connection.query('SELECT 1'); return true; }
    finally { await connection.end(); }
  }, 'MySQL');
  await waitFor(() => redis('ping') === 'PONG', 'Redis');
  const port = await freePort();
  const secret = config.JWT_SECRET;
  cpSync(join(root, 'apps/api/templates'), join(directory, 'templates'), { recursive: true });
  writeFileSync(join(directory, 'package.json'), readFileSync(join(root, 'apps/api/package.json')));
  application = spawn(process.execPath, [join(root, 'apps/api/dist/main.js')], {
    cwd: directory,
    env: {
      ...config, PATH: process.env.PATH, TMPDIR: tmpdir(), NODE_ENV: 'test', PORT: String(port), APIPREFIX: '/api',
      DB_HOST: '127.0.0.1', DB_PORT: String(dbPort), REDIS_HOST: '127.0.0.1', REDIS_PORT: String(redisPort),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  application.stdout.on('data', chunk => { log += chunk; });
  application.stderr.on('data', chunk => { log += chunk; });
  const base = `http://127.0.0.1:${port}/api`;
  await waitFor(async () => (await fetch(`${base}/config/queryFronet`)).ok, 'API startup');
  console.log('PASS Node/Nest startup, MySQL, Redis, module injection and route registration');
  const unregistered = jwt.sign({ id: 900001, role: 'user', email: 'smoke@example.invalid' }, secret, { expiresIn: '5m' });
  async function check(path, status, options = {}) {
    const response = await fetch(base + path, { ...options, signal: AbortSignal.timeout(10000), redirect: 'manual' });
    assert.equal(response.status, status, `${options.method || 'GET'} ${path}`);
    return response;
  }
  const json = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const login = await check('/auth/login', 200, json({ username: config.OPENFLOWER_ADMIN_EMAIL, password: config.OPENFLOWER_ADMIN_PASSWORD }));
  const adminToken = (await login.json()).data;
  assert.ok(typeof adminToken === 'string');
  const adminClaims = jwt.verify(adminToken, secret);
  assert.equal(adminClaims.role, 'super');
  const headers = { Authorization: `Bearer ${adminToken}` };
  const connection = await mysql.createConnection({ host: '127.0.0.1', port: dbPort, user: config.DB_USER,
    password: config.DB_PASS, database: config.DB_DATABASE });
  try {
    const [rows] = await connection.execute('SELECT configKey, configVal FROM config WHERE configKey IN (?, ?, ?)', ['baiduCode', 'baiduSiteId', 'userDefautlAvatar']);
    const defaults = Object.fromEntries(rows.map(row => [row.configKey, row.configVal]));
    assert.deepEqual(defaults, { baiduCode: '', baiduSiteId: '', userDefautlAvatar: '/logo.svg' });
  } finally { await connection.end(); }
  console.log('PASS documented development setup, password-protected Compose services, initial admin login and private site defaults');
  await check('/redisCache/get?key=token:900001', 404);
  await check('/redisCache/set', 404, json({ key: 'token:900001', val: 'bad' }));
  await check('/models/queryModelType', 404);
  await check('/models/setModelType', 404, json({}));
  await check('/models/delModelType', 404, json({}));
  await check('/upload/file', 401, { method: 'POST' });
  await check('/upload/ali/policy', 404);
  await check('/upload/direct/session', 401);
  await check('/midjourney/download', 401, json({ url: 'http://127.0.0.1/' }));
  await check('/auth/google', 503);
  await check('/auth/login', 400, json({}));
  await check('/customChatCredential', 401, { headers: { Authorization: 'Bearer invalid' } });
  // A valid JWT alone must never create a session.
  await check('/customChatCredential', 401, { headers: { Authorization: `Bearer ${unregistered}` } });
  assert.equal(redis('EXISTS', 'token:900001'), '0');
  const credential = await check('/customChatCredential', 200, { headers });
  assert.equal((await credential.json()).data.hasApiKey, false);
  assert.equal(redis('EXISTS', `token:${adminClaims.id}`), '1');
  const download = json({ url: 'http://169.254.169.254/latest/meta-data' });
  await check('/midjourney/download', 400, { ...download, headers: { ...download.headers, ...headers } });
  const proxy = '/midjourney/proxy?url=http%3A%2F%2F127.0.0.1%2F';
  await check(proxy, 401);
  await check(proxy, 400, { headers });
  console.log('PASS JWT authentication, Redis sessions, DTO validation, removed debug routes, upload guards and SSRF rejection');
  // Verify the SQL meaning of the upgraded cleanup filter against real records.
  const { DataSource, IsNull } = require('typeorm');
  const { ModelingEntity } = require(join(root, 'apps/api/dist/modules/modeling/entity/modeling.entity.js'));
  const ds = new DataSource({ type: 'mysql', host: '127.0.0.1', port: dbPort, username: config.DB_USER, password: config.DB_PASS, database: config.DB_DATABASE, entities: [ModelingEntity], synchronize: false });
  await ds.initialize();
  try {
    const repo = ds.getRepository(ModelingEntity);
    const success = await repo.save(repo.create({ userId: 900001, status: 'success' }));
    const pending = await repo.save(repo.create({ userId: 900001, status: null }));
    await repo.update({ status: IsNull() }, { status: 'failed' });
    assert.equal((await repo.findOneByOrFail({ id: success.id })).status, 'success');
    assert.equal((await repo.findOneByOrFail({ id: pending.id })).status, 'failed');
  } finally { await ds.destroy(); }
  console.log('PASS TypeORM null filtering preserves completed tasks');
  const Bull = require('bull');
  const queue = new Bull(`${id}-roundtrip`, { redis: { host: '127.0.0.1', port: redisPort, password: config.REDIS_PASSWORD } });
  try {
    // Bull's processing promise remains pending until the worker closes.
    void queue.process(async job => ({ value: job.data.value + 1 })).catch(error => { log += String(error); });
    const job = await queue.add({ value: 41 });
    await waitFor(async () => (await job.getState()) === 'completed', 'Bull queue completion');
    const result = await job.finished();
    assert.deepEqual(result, { value: 42 });
    assert.equal(await job.getState(), 'completed');
  } finally { await queue.close(); }
  console.log('PASS Bull queue serialization, Redis job processing and result retrieval');
} catch (error) {
  console.error(error.message);
  console.error(log.split('\n').slice(-25).join('\n'));
  process.exitCode = 1;
} finally {
  if (application && application.exitCode === null) {
    const exited = once(application, 'exit');
    application.kill('SIGTERM');
    const timeout = setTimeout(() => application.kill('SIGKILL'), 5000);
    await exited;
    clearTimeout(timeout);
  }
  if (composeStarted) { try { compose('down', '--volumes', '--remove-orphans'); } catch { console.error(`Cleanup required for test Compose project ${id}`); process.exitCode = 1; } }
  rmSync(directory, { recursive: true, force: true });
}
