export type LayoutHeaderMode = 'navigation' | 'account' | 'canvas' | 'page' | 'none'

export function resolveLayoutHeaderMode(
  path: string,
  embeddedAuthorizedLogin = false,
): LayoutHeaderMode {
  const normalizedPath = path.replace(/\/+$/, '') || '/'
  if (!embeddedAuthorizedLogin)
    return 'navigation'

  if (normalizedPath === '/home')
    return 'none'

  if (normalizedPath === '/canvas')
    return 'canvas'

  if (normalizedPath === '/projects')
    return 'page'

  return 'account'
}
