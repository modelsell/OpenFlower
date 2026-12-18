import { StatisticService } from './statistic.service';

function mockRepo(getRawManyReturn: any[] = [], getRawOneReturn: any = {}) {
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

/* midjourney: 用 getCount 返回成功/失败数；getRawMany 返回原因分组。
   通过 mockImplementation 让同一次 createQueryBuilder 调用链根据 select 区分。
   简化：让 getCount 依次返回 80(成功) / 20(失败)，getRawMany 返回原因数组。 */
function mockTaskRepo(successCount: number, failCount: number, reasons: { reason: string; count: string }[] = []) {
  const qb: any = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    getRawMany: jest.fn().mockResolvedValue(reasons),
    getCount: jest.fn()
      .mockResolvedValueOnce(successCount)
      .mockResolvedValueOnce(failCount)
      .mockResolvedValueOnce(successCount) /* previous 成功 */
      .mockResolvedValueOnce(failCount), /* previous 失败 */
  };
  return { createQueryBuilder: jest.fn().mockReturnValue(qb), __qb: qb } as any;
}

function makeQualityService(overrides: Record<string, any> = {}) {
  const repos = {
    userEntity: mockRepo(), chatLogEntity: mockRepo(), configEntity: mockRepo(),
    orderEntity: mockRepo(), midjourneyEntity: mockRepo(), lumaVideoEntity: mockRepo(),
    cramiPackageEntity: mockRepo(),
    balanceLogEntity: mockRepo(), accountLogEntity: mockRepo(),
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

describe('StatisticService.getTaskQualityStatistic', () => {
  test('returns per-type success/fail/rate + topReasons, with previous period', async () => {
    const reasons = [
      { reason: '图片生成超时', count: '8' },
      { reason: '提示词含敏感词', count: '5' },
    ];
    const { svc } = makeQualityService({
      midjourneyEntity: mockTaskRepo(80, 20, reasons),
      lumaVideoEntity: mockTaskRepo(40, 10, [{ reason: '任务轮询超时', count: '3' }]),
      replicateEntity: mockTaskRepo(30, 5, [{ reason: '任务查询失败', count: '2' }]),
      sunoEntity: mockTaskRepo(15, 5, []), /* music 无原因 */
      modelingEntity: mockTaskRepo(10, 2, [{ reason: 'upstream error', count: '1' }]),
    });

    const res = await svc.getTaskQualityStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' });

    expect(res.tasks).toHaveLength(5);
    const image = res.tasks.find((t: any) => t.type === 'image');
    expect(image.success).toBe(80);
    expect(image.fail).toBe(20);
    expect(image.total).toBe(100);
    expect(image.successRate).toBe(80);
    expect(image.label).toBe('生图');
    expect(image.topReasons).toHaveLength(2);
    expect(image.topReasons[0]).toEqual({ reason: '图片生成超时', count: 8 });

    const music = res.tasks.find((t: any) => t.type === 'music');
    expect(music.topReasons).toEqual([]); /* music 无失败原因字段 */

    expect(res.previousTasks).toHaveLength(5);
  });

  test('successRate is null when total is 0', async () => {
    const { svc } = makeQualityService({
      midjourneyEntity: mockTaskRepo(0, 0, []),
      lumaVideoEntity: mockTaskRepo(0, 0, []),
      replicateEntity: mockTaskRepo(0, 0, []),
      sunoEntity: mockTaskRepo(0, 0, []),
      modelingEntity: mockTaskRepo(0, 0, []),
    });
    const res = await svc.getTaskQualityStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' });
    expect(res.tasks[0].successRate).toBeNull();
    expect(res.tasks[0].total).toBe(0);
  });

  test('caches result keyed by range', async () => {
    const { svc, redisCache } = makeQualityService();
    await svc.getTaskQualityStatistic({ startDate: '2026-06-04', endDate: '2026-06-06' });
    expect(redisCache.wishSet).toHaveBeenCalledWith(
      expect.stringContaining('taskQuality:range'),
      expect.any(Object),
      60 * 10,
    );
  });
});

describe('StatisticService.getTaskFailures', () => {
  test('returns paginated failure rows for a single taskType with count', async () => {
    /* midjourney 失败行：findAndCount 返回 [rows, count] */
    const failRows = [
      { id: 1, status: 4, model: 'flux', failedReason: '图片生成超时', userId: 10, createdAt: new Date('2026-06-05') },
      { id: 2, status: 5, model: 'mj', failedReason: '敏感词', userId: 11, createdAt: new Date('2026-06-06') },
    ];
    const mjRepo: any = {
      createQueryBuilder: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(failRows),
        getCount: jest.fn().mockResolvedValue(2),
      }),
    };
    const { svc } = makeQualityService({ midjourneyEntity: mjRepo });

    const res = await svc.getTaskFailures({ taskType: 'image', startDate: '2026-06-04', endDate: '2026-06-06', page: 1, size: 20 });

    expect(res.count).toBe(2);
    expect(res.rows).toHaveLength(2);
    expect(res.rows[0]).toMatchObject({ id: 1, taskType: 'image', label: '生图', model: 'flux', reason: '图片生成超时', userId: 10 });
  });

  test('music taskType returns rows with reason null', async () => {
    const sunoRepo: any = {
      createQueryBuilder: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{ id: 9, status: 4, modelName: 'suno-v4', userId: 5, createdAt: new Date() }]),
        getCount: jest.fn().mockResolvedValue(1),
      }),
    };
    const { svc } = makeQualityService({ sunoEntity: sunoRepo });
    const res = await svc.getTaskFailures({ taskType: 'music' });
    expect(res.rows[0].reason).toBeNull();
    expect(res.rows[0].model).toBe('suno-v4');
  });

  test('no taskType queries all 5 tables and merges', async () => {
    /* 5 个 repo 各返回 1 行，count 1 */
    const makeRepo = (id: number) => ({
      createQueryBuilder: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{ id, status: 'failed', model: 'x', failed_reason: 'r', userId: 1, createdAt: new Date() }]),
        getCount: jest.fn().mockResolvedValue(1),
      }),
    }) as any;
    const { svc } = makeQualityService({
      midjourneyEntity: makeRepo(1), lumaVideoEntity: makeRepo(2), replicateEntity: makeRepo(3),
      sunoEntity: makeRepo(4), modelingEntity: makeRepo(5),
    });
    const res = await svc.getTaskFailures({ page: 1, size: 50 });
    expect(res.rows).toHaveLength(5);
    expect(res.count).toBe(5);
    const types = res.rows.map((r: any) => r.taskType).sort();
    expect(types).toEqual(['3d', 'image', 'imageproc', 'music', 'video']);
  });
});
