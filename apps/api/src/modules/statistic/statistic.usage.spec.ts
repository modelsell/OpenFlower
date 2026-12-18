import { StatisticService } from './statistic.service';

/* 复用 service.spec.ts 的 mockRepo 思路，但本 spec 独立，避免互相干扰 */
function mockRepo(getRawManyReturn: any[] = [], getRawOneReturn: any = { total: '0' }) {
  const qb: any = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    getRawMany: jest.fn().mockResolvedValue(getRawManyReturn),
    getRawOne: jest.fn().mockResolvedValue(getRawOneReturn),
    getCount: jest.fn().mockResolvedValue(0),
  };
  return { createQueryBuilder: jest.fn().mockReturnValue(qb), __qb: qb } as any;
}

function makeUsageService(overrides: Record<string, any> = {}) {
  const repos = {
    userEntity: mockRepo(), chatLogEntity: mockRepo(), configEntity: mockRepo(),
    orderEntity: mockRepo(), midjourneyEntity: mockRepo(), lumaVideoEntity: mockRepo(),
    cramiPackageEntity: mockRepo(),
    balanceLogEntity: mockRepo(
      [
        { date: '2026-06-04', consume: '100' },
        { date: '2026-06-05', consume: '200' },
        { date: '2026-06-06', consume: '300' },
      ],
      { totalConsume: '600', total: '600' },
    ),
    accountLogEntity: mockRepo(
      [],
      { totalRefund: '50' },
    ),
    replicateEntity: mockRepo(), sunoEntity: mockRepo(), modelingEntity: mockRepo(),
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

describe('StatisticService.getUsageStatistic', () => {
  test('returns daily consume series + totals + refund + net + byType', async () => {
    const { svc } = makeUsageService({
      balanceLogEntity: mockRepo(
        [
          { date: '2026-06-04', consume: '100' },
          { date: '2026-06-05', consume: '200' },
          { date: '2026-06-06', consume: '300' },
          { type: 'PAINT', total: '300' },
          { type: 'VIDEO', total: '200' },
          { type: 'CHAT', total: '100' },
        ],
        { totalConsume: '600', total: '600' },
      ),
      accountLogEntity: mockRepo([], { totalRefund: '50' }),
    });

    const res = await svc.getUsageStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' });

    expect(res.date).toEqual(['6.04', '6.05', '6.06']);
    expect(res.consume).toEqual([100, 200, 300]);
    expect(res.totalConsume).toBe(600);
    expect(res.totalRefund).toBe(50);
    expect(res.netConsume).toBe(550);
    expect(res.previousConsume).toBeDefined();
    expect(res.byType).toBeDefined();
    expect(res.byType.length).toBeGreaterThan(0);
  });

  test('caches result keyed by range', async () => {
    const { svc, redisCache } = makeUsageService();
    await svc.getUsageStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' });
    expect(redisCache.wishSet).toHaveBeenCalledWith(
      expect.stringContaining('usage:range'),
      expect.any(Object),
      60 * 10,
    );
  });

  test('handles zero refund gracefully (net = consume)', async () => {
    const { svc } = makeUsageService({
      balanceLogEntity: mockRepo([], { totalConsume: '0', total: '0' }),
      accountLogEntity: mockRepo([], { totalRefund: null }),
    });
    const res = await svc.getUsageStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' });
    expect(res.totalRefund).toBe(0);
    expect(res.netConsume).toBe(0);
  });
});
