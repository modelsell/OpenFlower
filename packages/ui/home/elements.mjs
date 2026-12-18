const shapes = {
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  branch: '<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="6" cy="19" r="2.5"/><path d="M6 7.5v9M18 10.5C18 17 6 11 6 16.5"/>',
  license: '<path d="M12 2 3.5 5.5V11c0 5 3 8.5 8.5 11 5.5-2.5 8.5-6 8.5-11V5.5Z"/><path d="m8 12 2.5 2.5 5.5-6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M7 3v18M17 3v18"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chat: '<path d="M20 11a8 8 0 0 1-8 8H5l-3 3V11a9 9 0 0 1 18 0Z"/><path d="M7 9h8M7 13h5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  video: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4Z"/>',
  music: '<path d="M10 17V5l10-2v12M10 9l10-2"/><ellipse cx="6.5" cy="18" rx="3.5" ry="3"/><ellipse cx="16.5" cy="16" rx="3.5" ry="3"/>',
  audio: '<path d="M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4"/>',
  modeling: '<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10v10M3 7l9 5 9-5M7.5 4.5l9 5V14"/>',
  projects: '<path d="M3 7V5a2 2 0 0 1 2-2h5l3 4h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  explore: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',
  account: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H7a3 3 0 1 1 3-3Zm0 0h5a3 3 0 1 0-3-3Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  nodes: '<rect x="2" y="3" width="6" height="6" rx="1"/><rect x="16" y="15" width="6" height="6" rx="1"/><path d="M8 6h5v12h3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
};

export function icon(name) {
  return `<svg class="om-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] || shapes.image}</svg>`;
}

export const brandMark = '<img class="om-mark" src="/logo.svg" width="32" height="32" alt="" aria-hidden="true">';

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

export const lines = text => escapeHtml(text).replaceAll('\n', '<br>');
export const arrow = icon('arrow');
export const repository = 'https://github.com/modelsell/OpenFlower';
export const sourceBadge = label => `<span class="om-source-badge">${icon('code')}${escapeHtml(label)}</span>`;
export const link = (path, text, classes = 'om-text-link') => `<a class="${classes}" href="${escapeHtml(path)}" data-app-link>${escapeHtml(text)}${arrow}</a>`;
export const wave = () => `<div class="om-wave" aria-hidden="true">${Array.from({ length: 42 }, (_, i) => `<i style="--h:${18 + ((i * 17 + i * i * 7) % 70)}%;--i:${i}"></i>`).join('')}</div>`;

export const proLink = (label, classes = 'om-button om-button-primary', path = '/') =>
  `<a class="${classes}" href="https://app.openflower.cc${path}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}${icon('external')}</a>`;
