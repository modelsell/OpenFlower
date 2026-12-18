import { SetModelDto } from './dto/setModel.dto';
import { ModelsService } from './models.service';

describe('ModelsService setModel', () => {
  it('propagates repository errors instead of reporting a false success', async () => {
    const repositoryError = new Error('database write failed');
    const repo: any = {
      save: jest.fn().mockRejectedValue(repositoryError),
    };
    const service = new ModelsService(repo, {} as any, { current: () => undefined } as any, {} as any);

    await expect(
      service.setModel({
        keyType: 2,
        modelName: 'test-model',
        key: 'test-key',
        status: true,
        model: 'test-model',
      } as SetModelDto),
    ).rejects.toBe(repositoryError);
  });
});
