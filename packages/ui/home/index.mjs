import { homeCopy, resolveHomeLanguage } from './content.mjs';
import { editionCopy } from './editions.mjs';
import { arrow, brandMark, escapeHtml, icon, link, proLink, repository, sourceBadge } from './elements.mjs';
import { renderStandard } from './standard.mjs';
import { renderPro } from './pro.mjs';
import { mountPro } from './pro-showcase.mjs';

export { homeCopy, resolveHomeLanguage, escapeHtml, icon, brandMark };

const defaultImages = {
  director: '/home-ui/assets/pro-director.webp',
  storyboard: '/home-ui/assets/pro-storyboard.webp',
  canvas: '/home-ui/assets/pro-canvas.webp',
  stage: '/home-ui/assets/pro-stage.webp',
  camera: '/home-ui/assets/pro-camera.webp',
  blocking: '/home-ui/assets/pro-blocking.webp',
  lighting: '/home-ui/assets/pro-lighting.webp',
  model: '/home-ui/assets/pro-model.webp',
  color: '/home-ui/assets/pro-color.webp',
  music: '/home-ui/assets/pro-music.webp',
  sequence: '/home-ui/assets/pro-sequence.webp',
  review: '/home-ui/assets/pro-review.webp',
  recording: '/home-ui/assets/pro-edit-demo.mp4',
  fragrance: '/home-ui/assets/amber-fragrance.webp',
  flight: '/home-ui/assets/amber-flight.webp',
  bloom: '/home-ui/assets/flower-bloom.jpg',
  blue: '/home-ui/assets/blue-bloom.webp',
  wind: '/home-ui/assets/sea-wind.webp',
  petal: '/home-ui/assets/drifting-petal.webp',
};

export function pageMeta(language = 'zh-CN', page = 'home') {
  const { title, description } = editionCopy[resolveHomeLanguage(language)][page];
  return { title, description };
}

function editionNav(e, page) {
  return [['home', e.select], ['standard', e.standard.name], ['pro', e.pro.name]].map(([id, label]) =>
    `<a href="${id === 'home' ? '/home' : '/home/' + id}" data-app-link ${page === id ? 'aria-current="page"' : ''}>${label}</a>`
  ).join('');
}

export function renderHeader(language = 'zh-CN', page = 'home') {
  const lang = resolveHomeLanguage(language);
  const c = homeCopy[lang];
  const e = editionCopy[lang];
  const nav = editionNav(e, page);
  return `<a class="om-skip" href="#om-main">${c.skip}</a><header class="om-header"><div class="om-header-inner">
    <a class="om-brand" href="/home" data-app-link aria-label="OpenFlower">${brandMark}<span>OpenFlower</span></a>
    <nav class="om-nav" aria-label="OpenFlower">${nav}</nav>
    <div class="om-header-actions">
      <button class="om-language" type="button" data-language aria-label="${c.language}">${icon('globe')}<span>${lang === 'en-US' ? '中文' : 'EN'}</span></button>
      ${page === 'pro' ? proLink(e.pro.enter, 'om-button om-button-small') : link('/projects', c.enter, 'om-button om-button-small')}
      <button class="om-menu" type="button" data-menu aria-label="${c.menu}" aria-expanded="false" aria-controls="om-mobile-nav">${icon('menu')}</button>
    </div>
    <nav class="om-mobile-nav" id="om-mobile-nav" aria-label="OpenFlower" hidden>${nav}</nav>
  </div></header>`;
}

function renderChoice(e, page, photo, alt, badge) {
  const c = e[page];
  const pro = page === 'pro';
  const classes = 'om-button om-button-primary';
  return `<article class="om-choice om-choice-${page}" aria-labelledby="om-${page}-title">
    <div class="om-choice-art">
      <img src="${photo}" alt="${escapeHtml(alt)}" width="1536" height="1024" fetchpriority="high">
      <span>${icon(pro ? 'film' : 'layers')}${c.label}</span>
    </div>
    <div class="om-choice-copy">
      <div class="om-choice-heading">
        <h2 id="om-${page}-title">OpenFlower <em>${pro ? 'Pro' : c.name}</em></h2>
        ${badge ? sourceBadge(badge) : ''}
      </div>
      <p>${c.summary}</p>
      <div class="om-choice-actions">
        ${pro ? proLink(c.enter, classes) : link('/image', c.enter, classes)}
        <a class="om-details" data-app-link href="/home/${page}" aria-label="${e.details} · ${c.name}">${e.details}${arrow}</a>
      </div>
    </div>
  </article>`;
}

function renderChooser(e, c, images) {
  return `<div class="om-picker om-container">
    <div class="om-welcome">
      <h1>${e.home.headline[0]}<em>${e.home.headline[1]}</em></h1>
      <p>${e.home.intro}</p>
    </div>
    <div class="om-choices">
      ${renderChoice(e, 'standard', images.bloom, c.prompt, c.sourceBadge)}
      ${renderChoice(e, 'pro', images.blue, e.pro.still)}
    </div>
    <details class="om-compare">
      <summary>${e.home.compare}${icon('down')}</summary>
      <table aria-label="${e.home.compare}">
        <thead><tr><td></td><th scope="col">${e.standard.name}</th><th scope="col">Pro</th></tr></thead>
        <tbody>${e.home.comparisons.map(([topic, standard, pro]) => `
          <tr><th scope="row">${topic}</th><td>${standard}</td><td>${pro}</td></tr>`).join('')}</tbody>
      </table>
    </details>
  </div>`;
}

function renderFooter(e, c, page) {
  return `<footer class="om-footer om-container">
    <a class="om-brand" href="/home" data-app-link>${brandMark}<span>OpenFlower</span></a>
    <nav aria-label="OpenFlower">${editionNav(e, page)}
      ${page === 'home' ? `<a href="${repository}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.sourceLink)}</a>` : ''}
      ${page === 'standard' ? ['/image', '/projects', '/pay'].map((path, i) => link(path, c.footerLinks[i])).join('') : ''}
    </nav>
    <span>© ${new Date().getFullYear()} OpenFlower</span>
  </footer>`;
}

export function renderHome({ language = 'zh-CN', page = 'home', images = defaultImages } = {}) {
  const lang = resolveHomeLanguage(language);
  const e = editionCopy[lang];
  const c = homeCopy[lang];
  const photos = Object.fromEntries(Object.entries({ ...defaultImages, ...images }).map(([key, url]) => [key, escapeHtml(url)]));
  const other = page === 'standard' ? 'pro' : 'standard';
  const back = `<nav class="om-switch om-container" aria-label="${e.select}">
    ${link('/home', e.select, 'om-back')}${link('/home/' + other, e[other].learn, 'om-other')}
  </nav>`;
  let body;
  if (page === 'pro') body = back + renderPro(e.pro, photos, lang === 'en-US' ? 1 : 0);
  else if (page === 'standard') body = back + renderStandard(c, photos);
  else body = renderChooser(e, c, photos);
  return `<main id="om-main" class="om-page-${escapeHtml(page)}" tabindex="-1">${body}</main>${renderFooter(e, c, page)}`;
}

export function withInvite(path, search = '') {
  if (!/^\/(?!\/)/.test(path)) return path;
  const params = new URLSearchParams(search);
  const code = params.get('inVitecode') || params.get('inviteCode');
  if (!code) return path;
  const destination = new URL(path, 'https://openflower.invalid');
  destination.searchParams.set('inVitecode', code);
  return destination.pathname + destination.search + destination.hash;
}

/** Enhance first-party rendered HTML; returns a cleanup function for SPA unmounts. */
export function mountHome(root, { navigate, onLanguageChange } = {}) {
  const controller = new AbortController();
  const { signal } = controller;
  if (root.querySelector('.om-page-pro')) mountPro(root, signal);
  for (const anchor of root.querySelectorAll('a[data-app-link]')) {
    anchor.setAttribute('href', withInvite(anchor.getAttribute('href'), window.location.search));
  }

  function selectTool(id, focus = false) {
    for (const tab of root.querySelectorAll('[data-tool]')) {
      const active = tab.dataset.tool === id;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    }
    for (const panel of root.querySelectorAll('[role="tabpanel"]')) panel.hidden = panel.id !== `om-panel-${id}`;
  }

  function closeMenu() {
    const menu = root.querySelector('#om-mobile-nav');
    if (menu) menu.hidden = true;
    root.querySelector('[data-menu]')?.setAttribute('aria-expanded', 'false');
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest('a, button');
    if (!target) return;
    if (target.hasAttribute('data-tool')) selectTool(target.dataset.tool);
    if (target.hasAttribute('data-tool-shortcut')) selectTool(target.dataset.toolShortcut);
    if (target.hasAttribute('data-language')) onLanguageChange?.();
    if (target.hasAttribute('data-menu')) {
      const menu = root.querySelector('#om-mobile-nav');
      if (menu) {
        menu.hidden = !menu.hidden;
        target.setAttribute('aria-expanded', String(!menu.hidden));
      }
    }
    if (target.tagName === 'A') {
      closeMenu();
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = target.getAttribute('href');
      if (href?.startsWith('#')) {
        const section = root.querySelector(href);
        if (section) {
          event.preventDefault();
          section.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
          if (section.hasAttribute('tabindex')) section.focus({ preventScroll: true });
        }
      } else if (target.hasAttribute('data-app-link') && navigate) {
        event.preventDefault();
        navigate(href);
      }
    }
  }, { signal });

  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const wasOpen = root.querySelector('[data-menu]')?.getAttribute('aria-expanded') === 'true';
      closeMenu();
      if (wasOpen) root.querySelector('[data-menu]')?.focus();
    }
    if (!(event.target instanceof Element) || !event.target.matches('[data-tool]')) return;
    const tabs = [...root.querySelectorAll('[data-tool]')];
    const index = tabs.indexOf(event.target);
    const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (next !== undefined) { event.preventDefault(); selectTool(tabs[next].dataset.tool, true); }
  }, { signal });
  return () => controller.abort();
}
