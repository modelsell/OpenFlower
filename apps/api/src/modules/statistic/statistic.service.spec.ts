import { StatisticService } from './statistic.service';

/* 构造一个 mock Repository：只实现 createQueryBuilder 链式调用需要的部分。 */
function mockRepo(countReturn: number, sumReturn: string = '0') {
  const qb: any = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue({ count: String(countReturn), revenue: sumReturn, total: sumReturn }),
    getRawMany: jest.fn().mockResolvedValue([]),
    getCount: jest.fn().mockResolvedValue(countReturn),
  };
  return {
    createQueryBuilder: jest.fn().mockReturnValue(qb),
    count: jest.fn().mockResolvedValue(countReturn),
    __qb: qb,
  } as any;
}

function makeService(overrides: Record<string, any> = {}) {
  const repos = {
    userEntity: mockRepo(0),
    chatLogEntity: mockRepo(0),
    configEntity: mockRepo(0),
    orderEntity: mockRepo(0, '0'),
    midjourneyEntity: mockRepo(0),
    lumaVideoEntity: mockRepo(0),
    cramiPackageEntity: mockRepo(0),
    balanceLogEntity: mockRepo(0),
    accountLogEntity: mockRepo(0),
    replicateEntity: mockRepo(0),
    sunoEntity: mockRepo(0),
    modelingEntity: mockRepo(0),
    ...overrides,
  };
  const redisCache = { wishGet: jest.fn().mockResolvedValue(null), wishSet: jest.fn().mockResolvedValue(undefined) };
  const svc = new StatisticService(
    repos.userEntity, repos.chatLogEntity, repos.configEntity, repos.orderEntity,
    repos.midjourneyEntity, repos.lumaVideoEntity, redisCache as any, repos.cramiPackageEntity,
    repos.balanceLogEntity, repos.accountLogEntity, repos.replicateEntity,
    repos.sunoEntity, repos.modelingEntity,
  );
  return { svc, repos, redisCache };
}

describe('StatisticService.getBaseStatisticByRange', () => {
  test('returns current + previous snapshots for a 3-day range', async () => {
    const { svc, repos } = makeService({
      userEntity: mockRepo(5),
      chatLogEntity: mockRepo(10),
      orderEntity: mockRepo(2, '199.50'),
      midjourneyEntity: mockRepo(3),
      lumaVideoEntity: mockRepo(1),
    });

    const res = await svc.getBaseStatisticByRange({ startDate: '2026-06-04', endDate: '2026-06-06' });

    /* chatLog mock 对 CHAT/PAINT 两次 getCount 都返回 10，故 newDrawCount = paint(10) + mj(3) = 13 */
    expect(res.current).toMatchObject({ userCount: 5, newChatCount: 10, newDrawCount: 13, newVideoCount: 1 });
    expect(res.current.paidOrderCount).toBe(2);
    expect(res.current.paidRevenue).toBe(199.5);
    expect(res.previous).toBeDefined();
    expect(res.previous).toMatchObject({ userCount: 5, newChatCount: 10 });
    /* 两次区间查询：current + previous，至少 2 次 createQueryBuilder 调用 per entity */
    expect(repos.userEntity.createQueryBuilder.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  test('caches result keyed by range string', async () => {
    const { svc, redisCache } = makeService();
    await svc.getBaseStatisticByRange({ startDate: '2026-06-04', endDate: '2026-06-06' });
    expect(redisCache.wishSet).toHaveBeenCalledWith(
      expect.stringContaining('2026-06-04'),
      expect.any(Object),
      60 * 10,
    );
  });

  test('falls back to last-7-days when no params', async () => {
    const { svc, redisCache } = makeService();
    await svc.getBaseStatisticByRange({});
    expect(redisCache.wishSet).toHaveBeenCalledWith(
      expect.stringContaining('base:range'),
      expect.any(Object),
      60 * 10,
    );
  });
});

describe('StatisticService.getChatStatistic', () => {
  test('days mode returns legacy shape without previous', async () => {
    const qb: any = {
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { date: '2026-06-06', count: '4' },
      ]),
    };
    const chatLogRepo: any = { createQueryBuilder: jest.fn().mockReturnValue(qb) };
    const mjQb: any = { ...qb, getRawMany: jest.fn().mockResolvedValue([{ date: '2026-06-06', count: '2' }]) };
    const mjRepo: any = { createQueryBuilder: jest.fn().mockReturnValue(mjQb) };
    const lumaQb: any = { ...qb, getRawMany: jest.fn().mockResolvedValue([{ date: '2026-06-06', count: '1' }]) };
    const lumaRepo: any = { createQueryBuilder: jest.fn().mockReturnValue(lumaQb) };
    const { svc } = makeService({
      chatLogEntity: chatLogRepo,
      midjourneyEntity: mjRepo,
      lumaVideoEntity: lumaRepo,
    });
    const res = await svc.getChatStatistic({ days: 1 } as any);
    expect(res).toHaveProperty('date');
    expect(res).toHaveProperty('chat');
    expect(res).toHaveProperty('draw');
    expect(res).toHaveProperty('video');
    expect(res).not.toHaveProperty('previous');
  });

  test('range mode returns daily series plus previous-period series', async () => {
    const perDay = (d: string, n: number) => ({ date: d, count: String(n) });
    const chatLogRepo: any = {
      createQueryBuilder: jest.fn().mockImplementation(() => {
        const qb: any = {
          select: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          groupBy: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          getRawMany: jest.fn().mockResolvedValue([
            perDay('2026-06-04', 1), perDay('2026-06-05', 2), perDay('2026-06-06', 3),
            perDay('2026-06-01', 5), perDay('2026-06-02', 5), perDay('2026-06-03', 5),
          ]),
        };
        return qb;
      }),
    };
    const { svc } = makeService({ chatLogEntity: chatLogRepo });
    const res = await svc.getChatStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' } as any);
    expect(res.date).toEqual(['6.04', '6.05', '6.06']);
    expect(res.chat).toEqual([1, 2, 3]);
    expect(res.previous).toBeDefined();
    expect(res.previous.chat).toEqual([5, 5, 5]);
  });
});

describe('StatisticService.getRevenueStatistic', () => {
  test('daily revenue series + previous + total + groups by package', async () => {
    const orderQb: any = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { date: '2026-06-04', revenue: '100.00' },
        { date: '2026-06-05', revenue: '200.00' },
        { date: '2026-06-06', revenue: '300.00' },
        /* previous period */
        { date: '2026-06-01', revenue: '50.00' },
        { date: '2026-06-02', revenue: '50.00' },
        { date: '2026-06-03', revenue: '50.00' },
      ]),
      getRawOne: jest.fn()
        .mockResolvedValueOnce({ total: '600.00' })   /* current 总额 */
        .mockResolvedValueOnce({ total: '150.00' }),  /* previous 总额 */
    };
    const orderRepo: any = { createQueryBuilder: jest.fn().mockReturnValue(orderQb) };
    const cramiRepo: any = { find: jest.fn().mockResolvedValue([{ id: 1, name: '月卡' }, { id: 2, name: '年卡' }]) };
    const { svc } = makeService({ orderEntity: orderRepo, cramiPackageEntity: cramiRepo } as any);

    const res = await svc.getRevenueStatistic({ startDate: '2026-06-04', endDate: '2026-06-06', groupBy: 'package' });
    expect(res.date).toEqual(['6.04', '6.05', '6.06']);
    expect(res.revenue).toEqual([100, 200, 300]);
    expect(res.total).toBe(600);
    expect(res.previousRevenue).toEqual([50, 50, 50]);
    expect(res.previousTotal).toBe(150);
    expect(res.groups).toBeDefined();
  });

  test('caches revenue result keyed by range + groupBy', async () => {
    const { svc, redisCache } = makeService();
    await svc.getRevenueStatistic({ startDate: '2026-06-04', endDate: '2026-06-06', groupBy: 'channel' } as any);
    expect(redisCache.wishSet).toHaveBeenCalledWith(
      expect.stringContaining('revenue:range'),
      expect.any(Object),
      60 * 10,
    );
  });
});

describe('StatisticService cleanup', () => {
  test('removed obsolete sliding-window helpers, kept getChatStatistic', () => {
    const { svc } = makeService();
    expect(typeof (svc as any).getChatStatistic).toBe('function');
    expect((svc as any).countChatsByTimeRange).toBeUndefined();
    expect((svc as any).countDrawsByTimeRange).toBeUndefined();
    expect((svc as any).countMjDrawsByTimeRange).toBeUndefined();
    expect((svc as any).countVideosByTimeRange).toBeUndefined();
  });
});
