import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { inspectRepository } from './lib/repository-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const problems = inspectRepository(root);
for (const app of ['web', 'admin', 'api', 'landing']) {
  if (!existsSync(join(root, 'apps', app, 'package.json'))) problems.push(`missing package metadata: apps/${app}`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Repository checks passed.');
}
