import { readFileSync } from 'node:fs';

const expected = readFileSync(new URL('../.nvmrc', import.meta.url), 'utf8').trim();
const [major, minor, patch] = process.versions.node.split('.').map(Number);
const [expectedMajor, expectedMinor, expectedPatch] = expected.split('.').map(Number);
if (major !== expectedMajor || minor < expectedMinor || (minor === expectedMinor && patch < expectedPatch)) {
  console.error(`OpenFlower requires Node.js >=${expected} <${expectedMajor + 1}; current version is ${process.version}. Run nvm use.`);
  process.exitCode = 1;
}
