/** Local history/upload ownership only; every API still authenticates the token on the server. */
export function resolveCreativeUserId(token: unknown): string {
  if (typeof token !== 'string') return ''
  const parts = token.split('.')
  if (parts.length !== 3) return ''
  try {
    const encoded = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=')))
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= Date.now() / 1000) return ''
    const id = payload.id
    if (typeof id !== 'number' && !(typeof id === 'string' && /^\d+$/.test(id))) return ''
    const numericId = Number(id)
    return Number.isSafeInteger(numericId) && numericId > 0 ? String(numericId) : ''
  } catch {
    return ''
  }
}
