import { HttpStatus } from '@nestjs/common';
import { ModelsController } from './models.controller';
import { ModelsService } from './models.service';

function setup() {
  const repository = { findOne: jest.fn().mockResolvedValue(null) };
  const catalog = { clientList: jest.fn().mockResolvedValue([]) };
  const service = new ModelsService(repository as any, {} as any, {} as any, catalog as any);
  return { controller: new ModelsController(service), repository, catalog };
}

describe('ModelsController default model', () => {
  it('returns the deduction for the explicitly configured default', async () => {
    const { controller, repository, catalog } = setup();
    repository.findOne.mockResolvedValue({ deduct: 2, deductType: 'model4' });

    await expect(controller.defaultModel()).resolves.toEqual({ deduct: 2, deductType: 'model4' });
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { defaultKey: '1' },
      select: { deduct: true, deductType: true },
    });
    expect(catalog.clientList).not.toHaveBeenCalled();
  });

  it('uses the chat catalog when there is no legacy default', async () => {
    const { controller, catalog } = setup();
    catalog.clientList.mockResolvedValue([{ model: 'chat-model', displayName: 'Chat model' }]);

    await expect(controller.defaultModel()).resolves.toEqual({ deduct: 0, deductType: 'model3' });
  });

  it('returns a 404 when there is no default or fallback model', async () => {
    const { controller } = setup();

    await expect(controller.defaultModel()).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
      message: '当前未配置可用的默认模型',
    });
  });
});
