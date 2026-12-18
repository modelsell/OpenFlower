import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const check = process.argv.includes('--check');
const license = readFileSync(join(root, 'LICENSE'), 'utf8');
const englishLicense = readFileSync(join(root, 'LICENSE.en'), 'utf8');
const notice = readFileSync(join(root, 'NOTICE'), 'utf8');
const problems = [];

// npm custom-license metadata requires the license file inside each package.
// Keep package copies deterministic; edit only root LICENSE, LICENSE.en, and NOTICE.
for (const group of ['apps', 'packages']) {
  for (const entry of readdirSync(join(root, group), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const directory = join(root, group, entry.name);
    const manifest = join(directory, 'package.json');
    if (!existsSync(manifest)) continue;
    const metadata = JSON.parse(readFileSync(manifest, 'utf8'));
    if (metadata.license !== 'SEE LICENSE IN OpenFlower-LICENSE.txt') {
      problems.push(`Incorrect license metadata: ${relative(root, manifest)}`);
    }
    for (const [name, content] of [
      ['OpenFlower-LICENSE.txt', license],
      ['OpenFlower-LICENSE.en.txt', englishLicense],
      ['NOTICE', notice],
    ]) {
      const path = join(directory, name);
      if (existsSync(path) && readFileSync(path, 'utf8') === content) continue;
      if (check) problems.push(`License copy out of date: ${relative(root, path)}`);
      else writeFileSync(path, content);
    }
  }
}
if (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).license !== 'SEE LICENSE IN LICENSE') {
  problems.push('Incorrect root license metadata');
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log(check ? 'License metadata and package notices are consistent.' : 'Package license files synchronized.');
}
