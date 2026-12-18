export function getUploadAuthorization(target: string, endpoint: string, page: string, token: string): Record<string, string> {
  try {
    if (!token || new URL(target, page).href !== new URL(endpoint, page).href) return {}
    return { Authorization: `Bearer ${token}` }
  } catch { return {} }
}
