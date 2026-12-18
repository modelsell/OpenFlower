import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SetConfigDto } from './setConfig.dto';

describe('SetConfigDto', () => {
  it('preserves nested config values when whitelist validation is enabled', async () => {
    const dto = plainToInstance(SetConfigDto, {
      settings: [{ configKey: 'emailRegisterStatus', configVal: '1' }],
    });

    const errors = await validate(dto, { whitelist: true });

    expect(errors).toHaveLength(0);
    expect(dto.settings).toEqual([{ configKey: 'emailRegisterStatus', configVal: '1' }]);
  });
});
