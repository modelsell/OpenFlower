export const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' },
  { value: 'fr-FR', label: 'Français' },
  { value: 'ru-RU', label: 'Русский' },
  { value: 'ja-JP', label: '日本語' },
  { value: 'vi-VN', label: 'Tiếng Việt' },
  { value: 'zh-TW', label: '繁體中文' },
] as const

export type Language = typeof LANGUAGE_OPTIONS[number]['value']

const LANGUAGE_ALIASES: Readonly<Record<string, Language>> = {
  'zh': 'zh-CN',
  'zhcn': 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zhtw': 'zh-TW',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  'zh-hant': 'zh-TW',
  'en': 'en-US',
  'en-us': 'en-US',
  'fr': 'fr-FR',
  'fr-fr': 'fr-FR',
  'ru': 'ru-RU',
  'ru-ru': 'ru-RU',
  'ja': 'ja-JP',
  'ja-jp': 'ja-JP',
  'vi': 'vi-VN',
  'vi-vn': 'vi-VN',
}

export function normalizeLanguage(value?: string | null): Language | null {
  const normalized = String(value || '').trim().replaceAll('_', '-').toLowerCase()
  if (!normalized)
    return null
  if (normalized.startsWith('zh-hant'))
    return 'zh-TW'
  if (normalized.startsWith('zh-hans'))
    return 'zh-CN'
  return LANGUAGE_ALIASES[normalized] || LANGUAGE_ALIASES[normalized.split('-')[0]] || null
}

export function resolveLanguageFromSearch(search: string): Language | null {
  const params = new URLSearchParams(search)
  return normalizeLanguage(params.get('lang') || params.get('language'))
}
