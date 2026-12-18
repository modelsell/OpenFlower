import { StatisticController } from './statistic.controller';

function makeController() {
  const service: any = {
    getBaseStatisticByRange: jest.fn().mockResolvedValue({ current: {}, previous: {} }),
    getChatStatistic: jest.fn().mockResolvedValue({ date: [], chat: [], draw: [], video: [] }),
    getRevenueStatistic: jest.fn().mockResolvedValue({ date: [], revenue: [], groups: [] }),
    getUsageStatistic: jest.fn().mockResolvedValue({ date: [], consume: [], totalConsume: 0, totalRefund: 0, netConsume: 0, byType: [] }),
    getTaskQualityStatistic: jest.fn().mockResolvedValue({ tasks: [], previousTasks: [] }),
    getTaskFailures: jest.fn().mockResolvedValue({ rows: [], count: 0 }),
  };
  const ctrl = new StatisticController(service);
  return { ctrl, service };
}

describe('StatisticController new range endpoints', () => {
  test('baseByRange delegates to service with query', async () => {
    const { ctrl, service } = makeController();
    const res = await ctrl.getBaseStatisticByRange({ startDate: '2026-06-04', endDate: '2026-06-06' } as any);
    expect(service.getBaseStatisticByRange).toHaveBeenCalledWith({ startDate: '2026-06-04', endDate: '2026-06-06' });
    expect(res).toEqual({ current: {}, previous: {} });
  });

  test('chatByRange delegates to getChatStatistic', async () => {
    const { ctrl, service } = makeController();
    await ctrl.getChatByRange({ startDate: '2026-06-04', endDate: '2026-06-06' } as any);
    expect(service.getChatStatistic).toHaveBeenCalled();
  });

  test('revenue delegates with groupBy', async () => {
    const { ctrl, service } = makeController();
    await ctrl.getRevenue({ startDate: '2026-06-04', endDate: '2026-06-06', groupBy: 'channel' } as any);
    expect(service.getRevenueStatistic).toHaveBeenCalledWith({ startDate: '2026-06-04', endDate: '2026-06-06', groupBy: 'channel' });
  });

  test('usage delegates to service', async () => {
    const { ctrl, service } = makeController();
    await ctrl.getUsage({ startDate: '2026-06-04', endDate: '2026-06-06' } as any);
    expect(service.getUsageStatistic).toHaveBeenCalledWith({ startDate: '2026-06-04', endDate: '2026-06-06' });
  });

  test('taskQuality delegates to service', async () => {
    const { ctrl, service } = makeController();
    await ctrl.getTaskQuality({ startDate: '2026-06-04', endDate: '2026-06-06' } as any);
    expect(service.getTaskQualityStatistic).toHaveBeenCalled();
  });

  test('taskFailures delegates with filters', async () => {
    const { ctrl, service } = makeController();
    await ctrl.getTaskFailures({ taskType: 'image', reasonKeyword: '超时', page: 1, size: 20 } as any);
    expect(service.getTaskFailures).toHaveBeenCalledWith({ taskType: 'image', reasonKeyword: '超时', page: 1, size: 20 });
  });
});
