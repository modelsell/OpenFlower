import dayjs from 'dayjs'

/* 环比百分比。previous<=0 不除零；current===previous 为 flat。 */
export function deltaPct(current: number, previous: number): { pct: number | null; direction: 'up' | 'down' | 'flat' } {
  if (previous <= 0) {
    return { pct: null, direction: current > 0 ? 'up' : 'flat' }
  }
  if (current === previous) {
    return { pct: 0, direction: 'flat' }
  }
  const pct = Math.round(((current - previous) / previous) * 1000) / 10
  return { pct, direction: pct > 0 ? 'up' : 'down' }
}

/* 金额格式化：¥ + 千分位 + 最多 2 位小数（去尾零）。 */
export function formatMoney(n: number): string {
  if (n === 0) return '¥0'
  const neg = n < 0
  const abs = Math.abs(n)
  // 最多 2 位小数，去尾零
  const fixed = abs.toFixed(2).replace(/\.?0+$/, '')
  const withCommas = fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return (neg ? '-¥' : '¥') + withCommas
}

/* 整数千分位。 */
export function formatInt(n: number): string {
  return n.toLocaleString('en-US')
}

/* 区间标签：今日 / 单日 M.DD / 区间 M.DD-M.DD。 */
export function rangeLabel(startDate: string, endDate: string, todayISO: string): string {
  if (startDate === endDate && startDate === todayISO) return '今日'
  if (startDate === endDate) return dayjs(startDate).format('M.DD')
  return `${dayjs(startDate).format('M.DD')}-${dayjs(endDate).format('M.DD')}`
}

/* 上一期标签：较 M.DD-M.DD / 较 M.DD。 */
export function prevRangeLabel(startDate: string, endDate: string): string {
  const span = dayjs(endDate).diff(dayjs(startDate), 'day') + 1
  const prevEnd = dayjs(startDate).subtract(1, 'day')
  const prevStart = prevEnd.subtract(span - 1, 'day')
  if (span === 1) return `较 ${prevEnd.format('M.DD')}`
  return `较 ${prevStart.format('M.DD')}-${prevEnd.format('M.DD')}`
}
