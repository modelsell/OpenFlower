export function isLocalNetworkAbnormal(err?: any) {
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  } catch {}
  const msg = String(err?.message ?? err ?? '').toLowerCase()
  if (!msg) return false
  const hints = [
    'network',
    'failed to fetch',
    'timeout',
    'timed out',
    'offline',
    'disconnected',
    'err_network',
    'networkerror',
    'connection',
    'econn',
    'enet',
    'socket',
    'aborted',
    'abort',
  ]
  return hints.some((k) => msg.includes(k))
}
