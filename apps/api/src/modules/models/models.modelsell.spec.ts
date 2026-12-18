import { ModelsService } from './models.service';

describe('ModelsService Modelsell isolation', () => {
  it('does not disable or count usage against platform keys in BYOK context', async () => {
    const repo: any = {
      update: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    const service = new ModelsService(repo, {} as any, {
      current: () => ({ ownerUserId: 7, apiKey: 'sk-user' }),
    } as any, {} as any);

    await service.lockKey(10, 'invalid key', -2);
    await service.saveUseLog(10, 100);

    expect(repo.update).not.toHaveBeenCalled();
    expect(repo.createQueryBuilder).not.toHaveBeenCalled();
  });
});
