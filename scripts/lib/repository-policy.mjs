import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const environmentTemplates = new Set(['apps/api/.env.example', 'apps/admin/.env.example', 'apps/web/.env.example', 'deploy/.env.deploy.example']);
const privateMarkers = ['rocketai.xiaojingkeji' + '.net', 'Rocket-' + 'noAuth'];
const privateDataPatterns = [
  /\/Users\/[\w.-]+\//,
  /https?:\/\/(?:cdn|media)\.discordapp\.(?:com|net)\/attachments\/\d+\//i,
  /["']channel_id["']\s*:\s*["']\d{15,22}["']/,
];
const credentialPatterns = [
  /Bearer\s+eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\b(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{30,}\b/,
  /(?:^|\s)(?:\/\/[^\s]+:)?_authToken\s*=\s*[^\s$]{12,}/im,
  /\b(?:mysql|postgres(?:ql)?|rediss?|mongodb(?:\+srv)?):\/\/[^\s/:@]*:[^\s@/]+@/i,
  /\b(?:AK|SK)\s*=\s*["'][A-Za-z0-9_-]{20,}["']/,
  /[?&](?:access_token|api_key|token|signature|x-amz-signature)=[a-z0-9._%+-]{12,}/i,
  /-----BEGIN [A-Z ]+PRIVATE KEY-----/,
];

export function committableFiles(root) {
  return [...new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: root, encoding: 'utf8',
  }).split('\0').filter(Boolean))].filter(name => existsSync(join(root, name)));
}

export function inspectFile(name, content) {
  const problems = [];
  const file = basename(name);
  if ((/^\.env/i.test(file) && !environmentTemplates.has(name))
    || /\.(?:pem|key|p12|pfx|jks|sqlite3?|db|dump|sql\.(?:gz|bak)|tgz|zip|tar\.gz|log)$/i.test(file)
    || /^(?:id_(?:rsa|ed25519)|dump\.rdb)$/i.test(file)
    || /^(?:build|output|\.local)\//.test(name)
    || /(?:^|\/)(?:uploads|private-media|node_modules|coverage|dist|[^/]+-dist|service_file)(?:\/|$)/.test(name)
    || ['.DS_Store', 'full-database.sql', 'package-lock.json', 'yarn.lock'].includes(file)
    || (file === 'pnpm-lock.yaml' && name !== file)) {
    problems.push(`forbidden file: ${name}`);
  }
  // Names are checked even for binary files. Never print matched secret values.
  if (content.includes('\0')) return problems;
  if (environmentTemplates.has(name) && /^(?:JWT_SECRET|DB_PASS|DB_ROOT_PASSWORD|REDIS_PASSWORD|DEPLOY_PASSWORD|\w+_(?:ACCESS_KEY_ID|ACCESS_KEY_SECRET|CLIENT_SECRET|SECRET_KEY|ENCRYPTION_KEY|ADMIN_PASSWORD))\s*=[ \t]*\S/m.test(content)) {
    problems.push(`nonempty secret in template: ${name}`);
  }
  if (/^apps\/[^/]+\/src\//.test(name) && !/\.(?:spec|test)\.[^/]+$/.test(file)
    && /\b(?:const|let|var)\s+(?:apiKey|encryptionKey|accessKeySecret)\s*=\s*['"][^'"\n]{8,}['"]/i.test(content)) {
    problems.push(`hardcoded credential: ${name}`);
  }
  if (privateDataPatterns.some(pattern => pattern.test(content))) problems.push(`private data: ${name}`);
  for (const marker of privateMarkers) if (content.includes(marker)) problems.push(`private marker: ${name}`);
  for (const pattern of credentialPatterns) if (pattern.test(content)) problems.push(`credential pattern: ${name}`);
  return problems;
}

export function inspectRepository(root) {
  return committableFiles(root).flatMap(name => {
    const path = join(root, name);
    if (lstatSync(path).isSymbolicLink()) return [`committable symlink requires review: ${name}`];
    return inspectFile(name, readFileSync(path, 'utf8'));
  });
}
