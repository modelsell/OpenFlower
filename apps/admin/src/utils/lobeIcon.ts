const LOBE_ICON_PNG_BASE = 'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files'

const providerSlugs: Record<string, string> = {
  Ai360: 'ai360',
  AIStudio: 'aistudio',
  Alibaba: 'alibaba',
  AlibabaCloud: 'alibabacloud',
  ByteDance: 'bytedance',
  GoogleCloud: 'googlecloud',
  HuggingFace: 'huggingface',
  Midjourney: 'midjourney',
  OpenAI: 'openai',
  Qwen: 'qwen',
}

const variantSuffixes: Record<string, string> = {
  Color: '-color',
  Text: '-text',
  TextCn: '-text-cn',
  BrandColor: '-brand-color',
}

export function isLobeIconIdentifier(value?: string): boolean {
  return /^[A-Z][A-Za-z0-9]*(?:\.(?:Color|Mono|Text|TextCn|BrandColor))?$/.test(String(value || '').trim())
}

function toKebabCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

export function resolveLobeIconUrl(value?: string, theme: 'dark' | 'light' = 'dark'): string {
  const raw = String(value || '').replace(/`/g, '').trim()
  if (!raw || /^https?:\/\//i.test(raw)) return raw
  if (!isLobeIconIdentifier(raw)) return ''

  const [provider, variant = 'Mono'] = raw.split('.')
  const slug = providerSlugs[provider] || toKebabCase(provider)
  const suffix = variantSuffixes[variant] || ''
  return `${LOBE_ICON_PNG_BASE}/${theme}/${slug}${suffix}.png`
}
