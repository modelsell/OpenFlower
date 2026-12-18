import { defer, lastValueFrom, of } from 'rxjs';
import { ModelsellExecutionContext } from './modelsell-context';
import { ModelsellRequestContextInterceptor } from './modelsell-request-context.interceptor';

describe('ModelsellRequestContextInterceptor', () => {
  it('keeps the authenticated credential active while the request handler executes', async () => {
    const modelsellContext = new ModelsellExecutionContext();
    const credential = {
      enabled: true as const,
      ownerUserId: 3,
      credentialId: 2,
      apiKey: 'sk-user',
      baseUrl: 'https://www.modelsell.com' as const,
    };
    const interceptor = new ModelsellRequestContextInterceptor(modelsellContext);
    const executionContext = {
      switchToHttp: () => ({ getRequest: () => ({ modelsellCredential: credential }) }),
    } as any;

    const result = await lastValueFrom(
      interceptor.intercept(executionContext, {
        handle: () => defer(() => of(modelsellContext.current()?.ownerUserId)),
      }),
    );

    expect(result).toBe(3);
    expect(modelsellContext.current()).toBeNull();
  });
});
