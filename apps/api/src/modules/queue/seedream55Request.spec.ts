import { QueueService } from './queue.service';

describe('Seedream 5.5 queue validation', () => {
  it.each([
    { image: Array(11).fill('https://example.com/ref.png') },
    { resolution: '4K' },
    { outputFormat: 'webp' },
    { outputFormat: 'jpeg', background: 'transparent' },
  ])('rejects invalid input before saving a task or deducting balance: %j', async (invalid) => {
    const service: any = Object.create(QueueService.prototype);
    service.resolvePayerUserId = jest.fn().mockResolvedValue(3);
    service.userBalanceService = { prepareBillingOwner: jest.fn(), deductFromBalance: jest.fn() };
    service.midjourneyService = { addDrawQueue: jest.fn() };
    await expect(service.addMjDrawQueue({
      catalogModel: 'dola-seedream-5-5-261028', prompt: 'a boot', ...invalid,
    }, { user: { id: 3 } })).rejects.toThrow('Seedream 5.5');
    expect(service.midjourneyService.addDrawQueue).not.toHaveBeenCalled();
    expect(service.userBalanceService.deductFromBalance).not.toHaveBeenCalled();
  });
});
