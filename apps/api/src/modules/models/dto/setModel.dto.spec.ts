import { ValidationPipe } from '@nestjs/common';
import { SetModelDto } from './setModel.dto';

describe('SetModelDto', () => {
  it('preserves the model configuration after global whitelist validation', async () => {
    const payload = {
      keyType: 1,
      modelName: 'gpt-5.5',
      key: ['11111111'],
      secret: null,
      status: true,
      model: 'gpt-5.5',
      isDraw: false,
      keyWeight: 1,
      maxModelTokens: 4096,
      maxResponseTokens: 2000,
      proxyUrl: '',
      timeout: 300,
      deduct: 1,
      deductType: 'model4',
      maxRounds: 12,
      isMultimodal: true,
      category_id: 1,
      icon: 'https://cdn.aiznt.com/ai/model.png',
      isArbitraryMultimodal: false,
      isShow: '1',
      defaultKey: '1',
      hourLimit: 0,
      deductToken: 1000,
      order: 100,
      desc: '',
    };
    const pipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    });

    const result = await pipe.transform(payload, {
      type: 'body',
      metatype: SetModelDto,
      data: '',
    });

    expect(result).toEqual(payload);
  });
});
