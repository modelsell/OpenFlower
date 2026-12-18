export type HistoryType = 'image' | 'video' | 'music'
export interface HistoryTask {
  id: string | number
  dbId?: string | number
  type: HistoryType
  processor?: 'pic' | 'process'
  status?: string | number
}

// Providers have separate tables, so an ID alone cannot identify a history row.
export function historyKey(item: HistoryTask) {
  return `${item.processor ?? item.type}:${item.id}`
}

export function historyTaskTarget(item: HistoryTask) {
  // The display key may be a URL, title, or a provider's task ID.
  const id = Number(item.dbId)
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return { category: item.processor ?? item.type, id }
}

export function isRunning(item: HistoryTask) {
  const status = String(item.status ?? '').toLowerCase()
  switch (item.processor ?? item.type) {
    case 'video':
      return /pending|processing|running|queued/.test(status)
    case 'process':
      return status === 'starting' || status === 'processing'
    case 'pic':
      return status === '0' || status === '2'
    default:
      return status === '1' || status === '2'
  }
}
