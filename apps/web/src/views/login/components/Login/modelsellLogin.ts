export function buildModelsellLoginUrl(apiBase: string | undefined, returnPaths: unknown[]) {
  const redirect = returnPaths
    .filter((value): value is string => typeof value === 'string')
    .map(value => value.trim())
    .find(value => value.startsWith('/')
      && !value.startsWith('//')
      && !value.includes('\\')
      && !/^\/login(?:[?#]|$)/.test(value)) || '/projects'
  const base = String(apiBase || '/api').replace(/\/+$/, '')
  return `${base}/auth/modelsell/start?${new URLSearchParams({ redirect })}`
}
