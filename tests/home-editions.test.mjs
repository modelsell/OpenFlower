import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { pageMeta, renderHeader, renderHome, withInvite } from '../packages/ui/home/index.mjs';

const languages = ['zh-CN', 'en-US'];
const proUrl = 'https://app.openflower.cc/';
const destinations = {
  home: ['/home/standard', '/home/pro', '/image', proUrl],
  standard: ['/home', '/home/pro', '/chat', '/image', '/video', '/music', '/audio', '/modeling', '/projects'],
  pro: ['/home', '/home/standard', proUrl],
};

for (const language of languages) {
  test(`${language} identifies Standard as source available and links to its repository and license`, () => {
    const home = renderHome({ language });
    const standard = renderHome({ language, page: 'standard' });
    const pro = renderHome({ language, page: 'pro' });
    const badge = language === 'zh-CN' ? '源码公开' : 'Source available';
    const cards = home.match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
    assert.ok(cards.find(card => card.includes('om-choice-standard')).includes(badge));
    assert.ok(!cards.find(card => card.includes('om-choice-pro')).includes(badge));
    assert.ok(standard.includes(badge));
    assert.match(standard, /href="#om-source"/);
    assert.doesNotMatch(pro, /om-source-badge|OF-NC-SA|github\.com\/modelsell\/OpenFlower/);
    const section = standard.match(/<section [^>]*id="om-source"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(section?.includes('OF-NC-SA-1.0'));
    assert.ok(section.includes(language === 'zh-CN' ? '非商业用途' : 'non-commercial'));
    const links = [...section.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)];
    for (const [tag] of links) {
      assert.match(tag, /rel="noopener noreferrer"/);
      assert.doesNotMatch(tag, /data-app-link/);
    }
    for (const path of ['', '/blob/main/LICENSE', '/blob/main/docs/deployment/pm2-upload.md',
      '/blob/main/CONTRIBUTING.md', '/tree/main/apps/web', '/tree/main/apps/admin',
      '/tree/main/apps/api', '/tree/main/deploy']) {
      assert.ok(links.some(([, href]) => href === 'https://github.com/modelsell/OpenFlower' + path), path);
    }
  });

  test(`${language} pairs each product introduction with its own launch link`, () => {
    const choices = renderHome({ language }).match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? [];
    for (const [edition, launch] of [['standard', '/image'], ['pro', proUrl]]) {
      const choice = choices.find(card => card.includes(`href="/home/${edition}"`));
      assert.ok(choice?.includes(`href="${launch}"`), edition);
    }
  });

  for (const [page, paths] of Object.entries(destinations)) {
    const body = renderHome({ language, page });
    const html = renderHeader(language, page) + body;

    test(`${language} ${page} offers the correct destinations without relying on header or footer navigation`, () => {
      const main = body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
      assert.ok(main);
      for (const path of paths) assert.ok(main.includes(`href="${path}"`), path);
    });

    test(`${language} ${page} keeps invitation codes within the local app`, () => {
      for (const [tag, href] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>/g)) {
        if (/^\/(?!\/)/.test(href)) {
          assert.match(tag, /\bdata-app-link\b/);
          const invited = new URL(withInvite(href, '?inviteCode=demo'), 'https://openflower.invalid');
          assert.equal(invited.searchParams.get('inVitecode'), 'demo');
          invited.searchParams.delete('inVitecode');
          assert.equal(invited.pathname + invited.search + invited.hash, href);
        } else {
          assert.doesNotMatch(tag, /\bdata-app-link\b/);
          if (href.startsWith(proUrl)) {
            assert.equal(new URL(href).search, '');
            assert.match(tag, /\brel="[^"]*\bnoreferrer\b/);
          }
        }
      }
    });

    test(`${language} ${page} has unique IDs and valid fragment, label and control references`, () => {
      const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
      const targets = new Set(ids);
      assert.equal(targets.size, ids.length);
      for (const [, refs] of html.matchAll(/\s(?:href="#|(?:for|aria-controls|aria-labelledby)=")([^"]*)"/g)) {
        for (const id of refs.split(/\s+/)) assert.ok(targets.has(id), `Missing target #${id}`);
      }
    });
  }
}

test('each edition and language has its own title and description', () => {
  const metadata = languages.flatMap(language => Object.keys(destinations).map(page => pageMeta(language, page)));
  for (const key of ['title', 'description']) {
    const values = metadata.map(meta => meta[key].trim());
    assert.ok(values.every(Boolean));
    assert.equal(new Set(values).size, values.length);
  }
});

test('invite handling preserves absolute and protocol-relative Pro links', () => {
  for (const href of [proUrl, '//app.openflower.cc/', proUrl + 'pricing']) {
    assert.equal(withInvite(href, '?inVitecode=demo'), href);
  }
});

test('Pro has a local, on-demand recording and twelve distinct studio screenshots', () => {
  const html = renderHome({ page: 'pro' });
  const video = html.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video);
  assert.match(video, /controls playsinline preload="none"/);
  assert.doesNotMatch(video, /autoplay/);
  assert.match(video, /src="\/home-ui\/assets\/pro-edit-demo\.mp4"/);
  const files = new Set(Array.from(html.matchAll(/(?:src|poster)="\/home-ui\/assets\/(pro-[^"]+)"/g), m => m[1]));
  assert.equal(files.size, 13);
  for (const file of files) assert.ok(existsSync(new URL('../packages/ui/home/assets/' + file, import.meta.url)), file);
  for (const page of ['home', 'standard']) assert.doesNotMatch(renderHome({ page }), /\/assets\/pro-/);
});
