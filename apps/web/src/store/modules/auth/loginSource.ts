/** Presentation state only. API authentication still verifies the token on the server. */
export function isAuthorizedLoginToken(token: unknown): boolean {
  if (typeof token !== 'string') return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
    return payload?.loginSource === 'authorized_site'
      && typeof payload.exp === 'number'
      && payload.exp > Date.now() / 1000
  } catch {
    return false
  }
}

/** Only an authorized session inside an iframe uses the compact embedded layout. */
export function isEmbeddedAuthorizedLoginToken(
  token: unknown,
  isFramed = typeof window !== 'undefined' && window.self !== window.top,
): boolean {
  return isFramed && isAuthorizedLoginToken(token)
}
