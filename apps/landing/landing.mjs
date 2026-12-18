import { pageMeta, mountHome, renderHeader, renderHome, resolveHomeLanguage } from './home-ui/index.mjs';

const root = document.getElementById('openflower-home');
const page = root.dataset.page;
let language = 'zh-CN';
let cleanup;
try {
  const setting = JSON.parse(localStorage.getItem('appSetting') || 'null');
  language = resolveHomeLanguage(setting?.data?.language || localStorage.getItem('lang') || 'zh-CN');
} catch { /* Storage can be unavailable in private browsing. */ }

function initialize({ render = true } = {}) {
  cleanup?.();
  if (render) root.innerHTML = renderHeader(language, page) + renderHome({ language, page });
  const meta = pageMeta(language, page);
  document.documentElement.lang = language;
  document.title = meta.title;
  document.querySelector('meta[name="description"]').content = meta.description;
  document.querySelector('meta[property="og:title"]').content = meta.title;
  document.querySelector('meta[property="og:description"]').content = meta.description;
  cleanup = mountHome(root, {
    onLanguageChange() {
      language = language === 'zh-CN' ? 'en-US' : 'zh-CN';
      try {
        localStorage.setItem('lang', language);
        const setting = JSON.parse(localStorage.getItem('appSetting') || 'null');
        localStorage.setItem('appSetting', JSON.stringify({
          ...setting,
          data: { ...setting?.data, language },
          expire: setting?.expire ?? null,
        }));
      } catch { /* Keep the language switch usable without storage. */ }
      initialize();
      root.querySelector('[data-language]')?.focus();
    },
  });
}

initialize({ render: language !== 'zh-CN' });
