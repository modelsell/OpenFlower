import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Only creates missing configuration; never reads or overwrites local secrets.
export function setupDevelopment(root) {
  const replacements = {
    JWT_SECRET: randomBytes(32).toString('hex'),
    DB_PASS: randomBytes(24).toString('hex'),
    DB_ROOT_PASSWORD: randomBytes(24).toString('hex'),
    REDIS_PASSWORD: randomBytes(24).toString('hex'),
    MODELSELL_CREDENTIAL_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    DB_SYNC: 'true',
    OPENFLOWER_ADMIN_EMAIL: 'admin@openflower.local',
    OPENFLOWER_ADMIN_PASSWORD: randomBytes(18).toString('base64url'),
  };
  const files = [
    ['apps/api/.env.example', 'apps/api/.env'],
    ['apps/web/.env.example', 'apps/web/.env.local'],
    ['apps/admin/.env.example', 'apps/admin/.env.local'],
  ];
  return files.map(([template, destination]) => {
    const content = readFileSync(join(root, template), 'utf8').replace(/^([A-Z_]+)=.*$/gm,
      (line, key) => template.startsWith('apps/api/') && key in replacements ? `${key}=${replacements[key]}` : line);
    try {
      writeFileSync(join(root, destination), content, { flag: 'wx', mode: 0o600 });
      return { path: destination, created: true };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      return { path: destination, created: false };
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  for (const result of setupDevelopment(resolve(import.meta.dirname, '..'))) {
    console.log(`${result.created ? 'Created' : 'Preserved'} ${result.path}`);
  }
  console.log('Review apps/api/.env for the local administrator credentials. Secrets are not printed.');
}
