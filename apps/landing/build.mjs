import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { escapeHtml, pageMeta, renderHeader, renderHome } from '@openflower/ui/home';

const file = path => fileURLToPath(new URL(path, import.meta.url));
const dist = file('./dist/');
rmSync(dist, { force: true, recursive: true });
mkdirSync(dist);
const template = readFileSync(file('./index.html'), 'utf8');
cpSync(fileURLToPath(new URL('.', import.meta.resolve('@openflower/ui/home'))), file('./dist/home-ui'), { recursive: true });

for (const page of ['home', 'standard', 'pro']) {
  const { title, description } = pageMeta('zh-CN', page);
  const html = template
    .replaceAll('OPENFLOWER_TITLE', escapeHtml(title))
    .replaceAll('OPENFLOWER_DESCRIPTION', escapeHtml(description))
    .replace('OPENFLOWER_PAGE', page)
    .replace('<!-- OPENFLOWER_HOME -->', renderHeader('zh-CN', page) + renderHome({ page }));
  // Directory indexes for static hosts and .html for extensionless Vite preview URLs.
  const path = page === 'home' ? 'home' : `home/${page}`;
  mkdirSync(file(`./dist/${path}`), { recursive: true });
  writeFileSync(file(`./dist/${path}/index.html`), html);
  writeFileSync(file(`./dist/${path}.html`), html);
  if (page === 'home') writeFileSync(file('./dist/index.html'), html);
}
cpSync(file('./logo.svg'), file('./dist/logo.svg'));
cpSync(file('./landing.mjs'), file('./dist/landing.mjs'));
cpSync(file('./OpenFlower-LICENSE.txt'), file('./dist/LICENSE.txt'));
cpSync(file('./OpenFlower-LICENSE.en.txt'), file('./dist/LICENSE.en.txt'));
cpSync(file('./NOTICE'), file('./dist/NOTICE.txt'));
