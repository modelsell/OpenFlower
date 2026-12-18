import { ValidationPipe } from '@nestjs/common';
import { ChatProcessDto } from './chatProcess.dto';

describe('ChatProcessDto', () => {
  it('preserves chat session options after global whitelist validation', async () => {
    const payload = {
      prompt: 'hello',
      options: {
        groupId: 42,
        model: 'gpt-5.5',
        temperature: 0.8,
        usingNetwork: true,
        enableTools: false,
      },
      references: [],
      appId: 0,
    };
    const pipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    });

    const result = await pipe.transform(payload, {
      type: 'body',
      metatype: ChatProcessDto,
      data: '',
    });

    expect(result).toEqual(payload);
  });
});
