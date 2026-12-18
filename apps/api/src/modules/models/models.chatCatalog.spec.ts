import { ModelsService } from './models.service';

describe('ModelsService chat catalog', () => {
  it('lists backend display models without requiring platform keys', async () => {
    const display = {
      clientList: jest.fn().mockResolvedValue([{
        model: 'gpt-test',
        displayName: 'GPT Test',
        categoryId: 3,
        icon: 'OpenAI',
        description: 'Test model',
        sort: 1,
        capabilities: { maxModelTokens: 64000, maxResponseTokens: 2048, maxRounds: 8 },
      }]),
    };
    const categories = { findAll: jest.fn().mockResolvedValue([{ id: 3, name: '通用', icon: 'OpenAI' }]) };
    const service = new ModelsService({} as any, categories as any, { current: () => null } as any, display as any);

    await expect(service.modelsList()).resolves.toMatchObject({
      modelMaps: {
        '1': [{
          model: 'gpt-test',
          modelName: 'GPT Test',
          deduct: 0,
          category_id: 3,
          icon: 'OpenAI',
          billingSource: 'user_custom_api',
          requiresCustomCredential: true,
        }],
      },
    });
  });
});
