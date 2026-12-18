import { ModelsellExecutionContext } from './modelsell-context';

describe('ModelsellExecutionContext', () => {
  it('keeps credentials isolated across concurrent async operations', async () => {
    const context = new ModelsellExecutionContext();
    const resolve = (ownerUserId: number, apiKey: string, delay: number) =>
      context.run({ enabled: true, ownerUserId, credentialId: ownerUserId, apiKey, baseUrl: 'https://www.modelsell.com' }, async () => {
        await new Promise((done) => setTimeout(done, delay));
        return context.current()?.apiKey;
      });

    await expect(Promise.all([resolve(1, 'sk-one', 5), resolve(2, 'sk-two', 1)])).resolves.toEqual(['sk-one', 'sk-two']);
    expect(context.current()).toBeNull();
  });

  it('marks platform billing as disabled for the active credential owner', () => {
    const context = new ModelsellExecutionContext();
    context.enter({ enabled: true, ownerUserId: 9, credentialId: 3, apiKey: 'sk-user', baseUrl: 'https://www.modelsell.com' });
    expect(context.shouldSkipPlatformBilling(9)).toBe(true);
    expect(context.shouldSkipPlatformBilling(8)).toBe(false);
  });
});
