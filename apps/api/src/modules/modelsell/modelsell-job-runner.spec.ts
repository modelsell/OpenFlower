import { ModelsellJobRunner, MODELSELL_JOB_OWNER_FIELD, MODELSELL_JOB_SUPPLIER_FIELD } from './modelsell-job-runner';

describe('ModelsellJobRunner', () => {
  it('stores only the credential owner in queue data', () => {
    const runner = new ModelsellJobRunner({} as any, {
      current: () => ({ ownerUserId: 12, apiKey: 'sk-never-in-redis', credentialId: 4, enabled: true, baseUrl: 'https://www.modelsell.com' }),
    } as any);

    const data = runner.decorate({ taskId: 'task-1' });

    expect(data[MODELSELL_JOB_OWNER_FIELD]).toBe(12);
    expect(JSON.stringify(data)).not.toContain('sk-never-in-redis');
  });

  it('fails closed when a queued credential is no longer enabled', async () => {
    const runner = new ModelsellJobRunner({ resolveEnabled: jest.fn().mockResolvedValue(null) } as any, {} as any);
    const callback = jest.fn();

    await expect(runner.run({ [MODELSELL_JOB_OWNER_FIELD]: 12 }, callback)).rejects.toThrow('不会回退到平台');
    expect(callback).not.toHaveBeenCalled();
  });

  it('can use a platform fallback only for legacy tasks without stored credential ownership', async () => {
    const callback = jest.fn().mockResolvedValue('platform-result');
    const runner = new ModelsellJobRunner({ resolveEnabled: jest.fn().mockResolvedValue(null) } as any, {} as any);

    await expect(runner.runForOwner(12, callback, false)).resolves.toBe('platform-result');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('rejects a new Modelsell-only task without an active credential', () => {
    const runner = new ModelsellJobRunner({} as any, { current: jest.fn().mockReturnValue(null) } as any);

    expect(() => runner.assertCurrentCredential()).toThrow('请先启用自有 KEY 模式');
  });

  it('reports whether the current request has a user credential', () => {
    const context = { current: jest.fn() };
    const runner = new ModelsellJobRunner({} as any, context as any);

    context.current.mockReturnValueOnce(null).mockReturnValueOnce({ ownerUserId: 12 });

    expect(runner.hasCurrentCredential()).toBe(false);
    expect(runner.hasCurrentCredential()).toBe(true);
  });

  it('pins the selected supplier without writing secrets into queue data', async () => {
    const credential = { ownerUserId: 12, supplierGroup: 'supplier-a', apiKey: 'sk-private' };
    const context = { current: () => credential, run: jest.fn((_credential, callback) => callback()) };
    const runner = new ModelsellJobRunner({ resolveEnabled: jest.fn().mockResolvedValue(credential) } as any, context as any);
    const data = runner.decorate({ taskId: 'task-1' });
    expect(data[MODELSELL_JOB_SUPPLIER_FIELD]).toBe('supplier-a');
    expect(JSON.stringify(data)).not.toContain('sk-private');
    await expect(runner.run(data, async () => 'result')).resolves.toBe('result');
    credential.supplierGroup = 'supplier-b';
    const callback = jest.fn();
    await expect(runner.run(data, callback)).rejects.toThrow('供应商分组已变化');
    expect(callback).not.toHaveBeenCalled();
  });

  it('also protects tasks queued before the first explicit supplier selection', async () => {
    const runner = new ModelsellJobRunner({ resolveEnabled: jest.fn().mockResolvedValue({ supplierGroup: 'supplier-b' }) } as any, {} as any);
    await expect(runner.run({ [MODELSELL_JOB_OWNER_FIELD]: 12, [MODELSELL_JOB_SUPPLIER_FIELD]: '' }, jest.fn())).rejects.toThrow('供应商分组已变化');
  });

  it('discards forged job ownership even when no user key is active', () => {
    const runner = new ModelsellJobRunner({} as any, { current: () => null } as any);
    expect(runner.decorate({ taskId: 'task-1', [MODELSELL_JOB_OWNER_FIELD]: 999, [MODELSELL_JOB_SUPPLIER_FIELD]: 'private' })).toEqual({ taskId: 'task-1' });
  });
});
