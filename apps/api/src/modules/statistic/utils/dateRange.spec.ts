import * as dayjs from 'dayjs';
import { parseRange, toHalfOpenBounds, previousRange, dailySeries } from './dateRange';

describe('dateRange utils', () => {
  test('parseRange: startDate+endDate wins over days', () => {
    const r = parseRange({ startDate: '2026-06-01', endDate: '2026-06-03' });
    expect(dayjs(r.start).format('YYYY-MM-DD')).toBe('2026-06-01');
    expect(dayjs(r.end).format('YYYY-MM-DD')).toBe('2026-06-03');
  });

  test('parseRange: only startDate supplied uses startDate..today', () => {
    const today = dayjs().format('YYYY-MM-DD');
    const r = parseRange({ startDate: '2026-06-01' });
    expect(dayjs(r.start).format('YYYY-MM-DD')).toBe('2026-06-01');
    expect(dayjs(r.end).format('YYYY-MM-DD')).toBe(today);
  });

  test('parseRange: only days supplied uses sliding window ending today', () => {
    const today = dayjs().format('YYYY-MM-DD');
    const start = dayjs().subtract(6, 'day').format('YYYY-MM-DD');
    const r = parseRange({ days: 7 });
    expect(dayjs(r.start).format('YYYY-MM-DD')).toBe(start);
    expect(dayjs(r.end).format('YYYY-MM-DD')).toBe(today);
  });

  test('parseRange: nothing supplied defaults to last 7 days', () => {
    const today = dayjs().format('YYYY-MM-DD');
    const start = dayjs().subtract(6, 'day').format('YYYY-MM-DD');
    const r = parseRange({});
    expect(dayjs(r.start).format('YYYY-MM-DD')).toBe(start);
    expect(dayjs(r.end).format('YYYY-MM-DD')).toBe(today);
  });

  test('parseRange: rejects invalid date like 2026-13-01', () => {
    expect(() => parseRange({ startDate: '2026-13-01', endDate: '2026-06-03' }))
      .toThrow('invalid date format, expected YYYY-MM-DD');
  });

  test('parseRange: rejects non-date string', () => {
    expect(() => parseRange({ startDate: 'not-a-date', endDate: '2026-06-03' }))
      .toThrow('invalid date format, expected YYYY-MM-DD');
  });

  test('toHalfOpenBounds: end is exclusive (next day 00:00)', () => {
    const r = parseRange({ startDate: '2026-06-01', endDate: '2026-06-03' });
    const b = toHalfOpenBounds(r);
    expect(dayjs(b.gte).format('YYYY-MM-DD HH:mm:ss')).toBe('2026-06-01 00:00:00');
    expect(dayjs(b.lt).format('YYYY-MM-DD HH:mm:ss')).toBe('2026-06-04 00:00:00');
  });

  test('previousRange: equal-length previous period for 3-day range', () => {
    const r = parseRange({ startDate: '2026-06-04', endDate: '2026-06-06' });
    const p = previousRange(r);
    expect(dayjs(p.start).format('YYYY-MM-DD')).toBe('2026-06-01');
    expect(dayjs(p.end).format('YYYY-MM-DD')).toBe('2026-06-03');
  });

  test('previousRange: 1-day range previous is the day before', () => {
    const r = parseRange({ startDate: '2026-06-06', endDate: '2026-06-06' });
    const p = previousRange(r);
    expect(dayjs(p.start).format('YYYY-MM-DD')).toBe('2026-06-05');
    expect(dayjs(p.end).format('YYYY-MM-DD')).toBe('2026-06-05');
  });

  test('dailySeries: inclusive day list in M.DD format', () => {
    const r = parseRange({ startDate: '2026-06-01', endDate: '2026-06-03' });
    const series = dailySeries(r.start, r.end);
    expect(series).toEqual(['6.01', '6.02', '6.03']);
  });
});
