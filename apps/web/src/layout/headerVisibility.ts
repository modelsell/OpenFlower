import { isHomePath } from '../router/paths'

export type LayoutHeaderMode = 'navigation' | 'account' | 'canvas' | 'page' | 'none'

export function resolveLayoutHeaderMode(
  path: string,
  embeddedAuthorizedLogin = false,
): LayoutHeaderMode {
  if (!embeddedAuthorizedLogin)
    return 'navigation'

  if (isHomePath(path))
    return 'none'

  const normalizedPath = path.replace(/\/+$/, '') || '/'
  if (normalizedPath === '/canvas')
    return 'canvas'

  if (normalizedPath === '/projects')
    return 'page'

  return 'account'
}
