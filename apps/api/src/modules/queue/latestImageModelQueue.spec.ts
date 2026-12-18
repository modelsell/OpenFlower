import { QueueService } from './queue.service';

describe('latest image model queued billing', () => {
  const models: [string, string][] = [
    ['gemini-nano-banana-2.1', 'imgNanoBanana21Price'],
    ['dola-seedream-5-0-flash-260915', 'imgSeedream50FlashPrice'],
    ['dola-seedream-5-0-pro-260628', 'imgSeedream50ProPrice'],
  ];

  test.each(models.flatMap(([model, priceKey]) => [true, false].map(catalog => [model, priceKey, catalog] as const)))('validates and charges %s with %s (catalog=%s)', async (model, priceKey, catalog) => {
    const configs: Record<string, any> = { mj_integral_type: 'mjDraw', [priceKey]: 7, imgFluxPrice: 99 };
    const globalConfigService = { getConfigs: jest.fn(async (keys: string[]) => configs[keys[0]]) };
    const userBalanceService = { prepareBillingOwner: jest.fn(), validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn() };
    const midjourneyService = { addDrawQueue: jest.fn(async data => ({ id: 91, ...data })) };
    const mjDrawQueue = { add: jest.fn(async () => ({ id: 'job-image' })) };
    const service = Object.assign(Object.create(QueueService.prototype), {
      globalConfigService, userBalanceService, midjourneyService, mjDrawQueue, jobIds: [],
      userConcurrencyService: { assertCanStartTask: jest.fn() },
      modelDisplayConfigService: { assertModelEnabled: jest.fn() },
      modelsellJobRunner: { decorate: data => data },
    }) as QueueService;

    const result = await service.addMjDrawQueue({
      model, mode: model, version: model, ...(catalog ? { catalogModel: model } : {}),
      prompt: 'a product photo', aspectRatio: '16:9', resolution: '2K', image: ['https://example.com/ref.png'],
    } as any, { user: { id: 7 }, query: {}, headers: {} } as any);

    expect(result).toMatchObject({ ok: true, id: 91 });
    expect(globalConfigService.getConfigs).toHaveBeenCalledWith([priceKey]);
    expect(userBalanceService.validateBalanceForUser).toHaveBeenCalledWith(7, 'mjDraw', 7);
    expect(userBalanceService.deductFromBalance).toHaveBeenCalledTimes(1);
    expect(userBalanceService.deductFromBalance).toHaveBeenCalledWith(7, 'mjDraw', 7, 7, expect.objectContaining({ details: expect.objectContaining({ model, relatedId: 'mj_91' }) }));
    expect(midjourneyService.addDrawQueue).toHaveBeenCalledWith(expect.objectContaining({ mode: model, version: model, resolution: '2K', image: ['https://example.com/ref.png'] }));
  });
});


describe('GPT Image 2.6 queue validation and billing', () => {
  function setup() {
    const configs = { mj_integral_type: 'mjDraw', imgGptImage2Price: 7, imgFluxPrice: 99 };
    const userBalanceService = { prepareBillingOwner: jest.fn(), validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn() };
    const midjourneyService = { addDrawQueue: jest.fn(async data => ({ id: 92, ...data })) };
    const mjDrawQueue = { add: jest.fn(async () => ({ id: 'job-gpt26' })) };
    const service = Object.assign(Object.create(QueueService.prototype), {
      globalConfigService: { getConfigs: jest.fn(async (keys: string[]) => configs[keys[0]]) },
      userBalanceService, midjourneyService, mjDrawQueue, jobIds: [],
      userConcurrencyService: { assertCanStartTask: jest.fn() },
      modelDisplayConfigService: { assertModelEnabled: jest.fn() }, modelsellJobRunner: { decorate: data => data },
    }) as QueueService;
    return { service, userBalanceService, midjourneyService, mjDrawQueue };
  }
  const req = { user: { id: 7 }, query: {}, headers: {} } as any;

  test.each(['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare'])('charges configured per-output price for %s', async model => {
    const { service, userBalanceService, midjourneyService } = setup();
    await service.addMjDrawQueue({ model, mode: model, version: model, catalogModel: model, prompt: 'birds', n: 3, size: 'auto', outputFormat: 'gif', frameCount: 9, frameDurationMs: 200 } as any, req);
    expect(userBalanceService.validateBalanceForUser).toHaveBeenCalledWith(7, 'mjDraw', 21);
    expect(userBalanceService.deductFromBalance).toHaveBeenCalledWith(7, 'mjDraw', 21, 21, expect.objectContaining({ details: expect.objectContaining({ relatedId: 'mj_92' }) }));
    expect(midjourneyService.addDrawQueue).toHaveBeenCalledWith(expect.objectContaining({ n: 3, frameCount: 9, frameDurationMs: 200 }));
  });

  test('uses the catalog model for billing even when legacy mode claims Midjourney', async () => {
    const { service, userBalanceService, midjourneyService } = setup();
    await service.addMjDrawQueue({ catalogModel: 'gpt-image-2.6-flare', model: 'MJ', mode: 'v', prompt: 'birds', n: 10, type: 'fast' } as any, req);
    expect(userBalanceService.validateBalanceForUser).toHaveBeenCalledWith(7, 'mjDraw', 70);
    expect(userBalanceService.deductFromBalance).toHaveBeenCalledWith(7, 'mjDraw', 70, 70, expect.anything());
    expect(midjourneyService.addDrawQueue).toHaveBeenCalledWith(expect.objectContaining({ model: 'gpt-image-2.6-flare', mode: 'gpt-image-2.6-flare' }));
  });

  test.each([
    { model: 'gpt-image-2.6-flare' },
    { mode: 'flux', version: 'gpt-image-2.6-flare' },
  ])('normalizes legacy model identifiers before validation, execution and billing: %j', async identifiers => {
    const { service, userBalanceService, midjourneyService } = setup();
    await service.addMjDrawQueue({ ...identifiers, prompt: 'birds', n: 2, type: 'fast' } as any, req);
    expect(userBalanceService.validateBalanceForUser).toHaveBeenCalledWith(7, 'mjDraw', 14);
    expect(midjourneyService.addDrawQueue).toHaveBeenCalledWith(expect.objectContaining({ catalogModel: 'gpt-image-2.6-flare', mode: 'gpt-image-2.6-flare', version: 'gpt-image-2.6-flare' }));
  });

  test.each([
    { outputFormat: 'svg', n: 2 }, { outputFormat: 'gif', stream: true },
    { outputFormat: 'jpeg', background: 'transparent' }, { outputFormat: 'png', outputCompression: 0 },
    { outputFormat: 'png', mask: { file_id: 'file-mask' }, markup: { file_id: 'file-markup' } },
  ])('rejects invalid parameters before adding a job or charging: %j', async options => {
    const { service, userBalanceService, midjourneyService, mjDrawQueue } = setup();
    await expect(service.addMjDrawQueue({ model: 'gpt-image-2.6-flare', mode: 'gpt-image-2.6-flare', prompt: 'bird', ...options } as any, req)).rejects.toThrow();
    expect(midjourneyService.addDrawQueue).not.toHaveBeenCalled();
    expect(mjDrawQueue.add).not.toHaveBeenCalled();
    expect(userBalanceService.deductFromBalance).not.toHaveBeenCalled();
  });
});
