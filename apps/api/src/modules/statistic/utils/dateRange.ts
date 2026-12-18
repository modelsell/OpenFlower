import * as dayjs from 'dayjs';
import { formatDate } from '@/common/utils/date';

export type RangeInput = { startDate?: string; endDate?: string; days?: number };
export type ResolvedRange = { start: Date; end: Date };

/* 把任意输入归一为 [start, end] 闭区间（end 为用户选的含日）。
 * 优先级：startDate+endDate > 单 startDate(到今天) > days(滑动窗口到今天) > 默认近7天。
 * 入参日期字符串期望 'YYYY-MM-DD'；end < start 时抛错。 */
export function parseRange(input: RangeInput): ResolvedRange {
  const { startDate, endDate, days } = input;

  /* 严格校验日期格式，避免 dayjs 静默溢出（如 '2026-13-01'） */
  if (startDate) {
    const parsed = dayjs(startDate, 'YYYY-MM-DD', true);
    if (!parsed.isValid() || parsed.format('YYYY-MM-DD') !== startDate) {
      throw new Error('invalid date format, expected YYYY-MM-DD');
    }
  }
  if (endDate) {
    const parsed = dayjs(endDate, 'YYYY-MM-DD', true);
    if (!parsed.isValid() || parsed.format('YYYY-MM-DD') !== endDate) {
      throw new Error('invalid date format, expected YYYY-MM-DD');
    }
  }

  if (startDate && endDate) {
    const start = dayjs(startDate).startOf('day');
    const end = dayjs(endDate).startOf('day');
    if (end.isBefore(start)) {
      throw new Error('endDate must be >= startDate');
    }
    return { start: start.toDate(), end: end.toDate() };
  }
  if (startDate) {
    const start = dayjs(startDate).startOf('day');
    const end = dayjs().startOf('day');
    if (end.isBefore(start)) {
      throw new Error('startDate must be <= today');
    }
    return { start: start.toDate(), end: end.toDate() };
  }
  const d = days && days > 0 ? days : 7;
  const end = dayjs().startOf('day');
  const start = end.subtract(d - 1, 'day');
  return { start: start.toDate(), end: end.toDate() };
}

/* 转成数据库半开区间：createdAt >= gte AND createdAt < lt。 */
export function toHalfOpenBounds(range: ResolvedRange): { gte: Date; lt: Date } {
  const gte = dayjs(range.start).startOf('day').toDate();
  const lt = dayjs(range.end).startOf('day').add(1, 'day').toDate();
  return { gte, lt };
}

/* 等长上一期：prevEnd = start - 1day，prevStart = prevEnd - (spanDays - 1)。 */
export function previousRange(range: ResolvedRange): ResolvedRange {
  const span = dayjs(range.end).diff(dayjs(range.start), 'day') + 1;
  const prevEnd = dayjs(range.start).subtract(1, 'day').startOf('day');
  const prevStart = prevEnd.subtract(span - 1, 'day');
  return { start: prevStart.toDate(), end: prevEnd.toDate() };
}

/* 闭区间日序列，格式 'M.DD'，与现有 countChatsByTimeRange 返回的 date 字段一致。 */
export function dailySeries(start: Date, end: Date): string[] {
  const series: string[] = [];
  let cur = dayjs(start).startOf('day');
  const last = dayjs(end).startOf('day');
  while (!cur.isAfter(last)) {
    series.push(formatDate(cur.toDate(), 'M.DD'));
    cur = cur.add(1, 'day');
  }
  return series;
}
