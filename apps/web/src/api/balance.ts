import { get } from '@/utils/request'

/* get rechargeLog */
export function fetchGetRechargeLogAPI<T>(data: { page?: number; size?: number }) {
  return get<T>({
    url: '/balance/rechargeLog',
    data,
  })
}

/* get usageLog */
export function fetchGetUsageLogAPI<T>(data: { page?: number; size?: number; operatorName?: string; period?: string }) {
  return get<T>({
    url: '/balance/usageLog',
    data,
  })
}

/* get usage summary by dimension */
export function fetchGetUsageSummaryAPI<T>(data: { groupBy: 'project' | 'canvas' | 'operator'; period?: string; operatorName?: string; page?: number; size?: number }) {
  return get<T>({
    url: '/balance/usageSummary',
    data,
  })
}

/* export usageLog as JSON */
export function exportUsageLogAPI<T>(data: { operatorName?: string; period?: string; mode?: 'detail' | 'summary'; groupBy?: 'project' | 'canvas' | 'operator' }) {
  return get<T>({
    url: '/balance/exportUsageLog',
    data,
  })
}

/* query balance */
export function fetchGetBalanceQueryAPI<T>() {
  return get<T>({
    url: '/balance/query',
  })
}
