export function cleanUrl(value: any) {
  return String(value || '').replace(/`/g, '').trim()
}
