import { lumaVideoAddDto } from '../lumaVideo/dto/lumaVideo.dto';
import { QueueController } from './queue.controller';

describe('QueueController video DTO metadata', () => {
  it('keeps the concrete video DTO type for the global validation pipe', () => {
    const parameterTypes = Reflect.getMetadata('design:paramtypes', QueueController.prototype, 'addLumaVideoQueue');
    expect(parameterTypes?.[0]).toBe(lumaVideoAddDto);
  });
});
