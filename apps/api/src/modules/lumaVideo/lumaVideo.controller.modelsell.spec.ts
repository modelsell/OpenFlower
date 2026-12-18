import { lumaVideoController } from './lumaVideo.controller';

describe('lumaVideoController Modelsell fallback polling', () => {
  it('uses the stored credential owner for fallback queries', async () => {
    const runner = {
      run: jest.fn(async (_data, callback) => callback()),
      runForOwner: jest.fn(),
    };
    const controller = new lumaVideoController({} as any, {} as any, {} as any, runner as any, {} as any);
    const callback = jest.fn().mockResolvedValue('task-result');

    await expect((controller as any).runFallbackQueryWithCredential({ modelsellOwnerUserId: 42, userId: 7 }, callback)).resolves.toBe('task-result');
    expect(runner.run).toHaveBeenCalledWith(expect.objectContaining({ modelsellOwnerUserId: 42 }), callback);
    expect(runner.runForOwner).not.toHaveBeenCalled();
  });

  it('recovers the creator credential for tasks created before ownership was persisted', async () => {
    const runner = {
      run: jest.fn(),
      runForOwner: jest.fn(async (_owner, callback) => callback()),
    };
    const controller = new lumaVideoController({} as any, {} as any, {} as any, runner as any, {} as any);
    const callback = jest.fn().mockResolvedValue('legacy-result');

    await expect((controller as any).runFallbackQueryWithCredential({ userId: 7 }, callback)).resolves.toBe('legacy-result');
    expect(runner.runForOwner).toHaveBeenCalledWith(7, callback, false);
  });
});
