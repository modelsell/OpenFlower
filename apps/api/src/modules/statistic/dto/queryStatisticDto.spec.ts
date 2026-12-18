import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QueryStatisticDto, QueryRevenueDto } from './queryStatisticDto.dto';

async function validateDto<Ctor extends new (...a: any[]) => any>(Ctor: Ctor, raw: any) {
  const dto = plainToInstance(Ctor, raw);
  return validate(dto, { skipMissingProperties: true });
}

describe('QueryStatisticDto', () => {
  test('accepts days only (legacy)', async () => {
    const errs = await validateDto(QueryStatisticDto, { days: 7 });
    expect(errs.length).toBe(0);
  });

  test('accepts startDate + endDate without days', async () => {
    const errs = await validateDto(QueryStatisticDto, { startDate: '2026-06-01', endDate: '2026-06-03' });
    expect(errs.length).toBe(0);
  });

  test('rejects non-numeric days', async () => {
    const errs = await validateDto(QueryStatisticDto, { days: 'abc' });
    expect(errs.length).toBeGreaterThan(0);
  });
});

describe('QueryRevenueDto', () => {
  test('accepts empty (defaults)', async () => {
    const errs = await validateDto(QueryRevenueDto, {});
    expect(errs.length).toBe(0);
  });

  test('accepts groupBy package/channel', async () => {
    expect((await validateDto(QueryRevenueDto, { groupBy: 'package' })).length).toBe(0);
    expect((await validateDto(QueryRevenueDto, { groupBy: 'channel' })).length).toBe(0);
  });

  test('rejects invalid groupBy', async () => {
    const errs = await validateDto(QueryRevenueDto, { groupBy: 'wallet' });
    expect(errs.length).toBeGreaterThan(0);
  });
});
