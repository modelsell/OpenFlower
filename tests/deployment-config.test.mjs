import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('Compose defines internal data services and health checks', () => {
  const compose = read('deploy/compose.yml');
  for (const service of ['mysql:', 'redis:', 'api:', 'web:']) assert.match(compose, new RegExp(service));
  assert.match(compose, /healthcheck:/);
  assert.doesNotMatch(compose, /3306:3306|6379:6379/);
  assert.match(compose, /MYSQL_PASSWORD/);
});

test('only the API mounts its private audio volume and preserves the optional origin in its env file', () => {
  const compose = read('deploy/compose.yml');
  const api = compose.split('\n  api:\n')[1].split('\n  web:\n')[0];
  assert.match(api, /env_file: \.\.\/apps\/api\/\.env/);
  assert.match(api, /NODE_ENV: production/);
  assert.match(api, /DB_SYNC: "false"/);
  assert.match(api, /OPENFLOWER_BIND_HOST: "0\.0\.0\.0"/);
  assert.match(api, /OPENFLOWER_PRIVATE_MEDIA_DIR: \/app\/private-media/);
  assert.match(api, /- private-media:\/app\/private-media/);
  assert.equal(compose.match(/- private-media:/g)?.length, 1);
  assert.match(compose, /^  private-media: \{\}$/m);
  assert.doesNotMatch(api, /OPENFLOWER_MEDIA_ORIGIN:/);
  assert.match(read('deploy/docker/api.Dockerfile'), /RUN install -d -m 0700 -o node -g node \/app\/private-media\nUSER node/);
});

test('containers use fixed official major images and non-root users', () => {
  const api = read('deploy/docker/api.Dockerfile');
  const web = read('deploy/docker/web.Dockerfile');
  const nodeImage = 'node:24.22.3-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54';
  assert.deepEqual([api, web].flatMap(file => [...file.matchAll(/^FROM (node:\S+)/gm)].map(match => match[1])), [nodeImage, nodeImage, nodeImage]);
  assert.match(api, /USER node/);
  assert.match(web, /FROM nginxinc\/nginx-unprivileged:1\.30\.4-/);
  assert.match(web, /USER 101/);
});

test('CI runs install, checks, tests, typecheck, build, and security scan', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.doesNotMatch(ci, /typecheck\s+continue-on-error:\s*true/);
  for (const command of ['--frozen-lockfile', 'pnpm check', 'pnpm test', 'pnpm --filter @openflower/web test:canvas', 'pnpm typecheck', 'pnpm audit --audit-level low', 'pnpm test:runtime', 'pnpm build', 'pnpm security:check']) {
    assert.ok(ci.includes(command), `missing CI command: ${command}`);
  }
});

test('PM2 uses the verified Node executable even if its daemon runs another version', () => {
  const deploy = read('scripts/deploy-openflower.sh');
  const config = deploy.match(/cat > "\$target" <<EOF\n(module\.exports = \{[\s\S]*?)\nEOF/)[1];
  const context = { module: { exports: {} }, process: { env: { OPENFLOWER_NODE_EXECUTABLE: '/opt/node-v24.20.0/bin/node' } } };
  runInNewContext(config, context);
  assert.equal(context.module.exports.apps[0].interpreter, '/opt/node-v24.20.0/bin/node');
  assert.ok(deploy.includes('OPENFLOWER_NODE_EXECUTABLE="$NODE_EXECUTABLE" pm2 startOrReload'));
});

test('PM2 deployment keeps server and runtime credentials in an ignored local environment file', () => {
  const ignore = read('.gitignore');
  const example = read('deploy/.env.deploy.example');

  assert.match(ignore, /^deploy\/\.env\.deploy\.local$/m);
  for (const key of [
    'DEPLOY_HOST',
    'DEPLOY_PORT',
    'DEPLOY_USER',
    'DEPLOY_SSH_KEY',
    'DEPLOY_PASSWORD',
    'DEPLOY_REMOTE_DIR',
    'DB_PASS',
    'REDIS_PASSWORD',
    'JWT_SECRET',
    'OPENFLOWER_TURNSTILE_SITE_KEY',
    'OPENFLOWER_TURNSTILE_SECRET_KEY',
  ]) {
    assert.ok(example.includes(`${key}=`), `missing deployment variable: ${key}`);
  }
  assert.doesNotMatch(example, /BEGIN [A-Z ]+PRIVATE KEY|sk-[A-Za-z0-9_-]{20,}/);
});

test('single native deploy script follows the new-api release and rollback flow', () => {
  const deploy = read('scripts/deploy-openflower.sh');

  for (const mode of ['--full', '--build-only', '--upload-only', '--config-only']) {
    assert.ok(deploy.includes(mode), `missing deployment mode: ${mode}`);
  }
  for (const command of [
    'pnpm --filter @openflower/api build:test',
    'pnpm --filter @openflower/web build',
    'pnpm --filter @openflower/admin build',
    'cp -R "$ROOT_DIR/apps/api/templates" "$BUILD_DIR/stage/apps/api/templates"',
    'CURRENT_LINK="$REMOTE_DIR/current"',
    'if [[ -L "$CURRENT_LINK" ]]',
    'PREVIOUS_TARGET="$(readlink -f "$CURRENT_LINK")"',
    'ln -sfnT "$RELEASE_DIR" "$CURRENT_LINK"',
    'pm2 startOrReload "$REMOTE_DIR/ecosystem.config.cjs"',
    'rollback_release "$PREVIOUS_TARGET"',
    'curl -fsS --max-time 3 "$url"',
    'JSON.stringify(process.env.VALUE',
    'use_artifact_release_id',
    'trap \'rm -f "$ARCHIVE_PATH" "$ENV_PATH"\' EXIT',
    'DEPLOY_PASSWORD="${DEPLOY_PASSWORD:-${DEPLOY_SSH_PASSWORD:-}}"',
    'validate_runtime_secrets',
    'validate_service_host DB_HOST',
    'validate_service_host REDIS_HOST',
    'GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET GOOGLE_CALLBACK_URL',
    'OPENFLOWER_PRIVATE_MEDIA_DIR OPENFLOWER_MEDIA_ORIGIN',
    'ALIYUN_CAPTCHA_ACCESS_KEY_ID ALIYUN_CAPTCHA_ACCESS_KEY_SECRET ALIYUN_CAPTCHA_SCENE_ID',
    'OPENFLOWER_TURNSTILE_SITE_KEY OPENFLOWER_TURNSTILE_SECRET_KEY',
  ]) {
    assert.ok(deploy.includes(command), `missing deployment behavior: ${command}`);
  }
  assert.doesNotMatch(deploy, /apt-get|nodesource|cloudsmith|systemctl|mysqldump|docker|nginx/i);
  assert.doesNotMatch(deploy, /require_var REDIS_PASSWORD/);
});

test('deployment scope contains no server bootstrap or proxy installer', () => {
  for (const removed of [
    'scripts/bootstrap-ubuntu.sh',
    'scripts/remote-activate.sh',
    'scripts/rollback-pm2.sh',
    'deploy/caddy/Caddyfile.template',
  ]) {
    assert.throws(() => read(removed), { code: 'ENOENT' });
  }
});
