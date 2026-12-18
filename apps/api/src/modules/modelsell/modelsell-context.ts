import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { ResolvedModelsellCredential } from './modelsell-credential.service';

@Injectable()
export class ModelsellExecutionContext {
  private readonly storage = new AsyncLocalStorage<ResolvedModelsellCredential | null>();

  run<T>(credential: ResolvedModelsellCredential | null, callback: () => T): T {
    return this.storage.run(credential, callback);
  }

  enter(credential: ResolvedModelsellCredential | null): void {
    this.storage.enterWith(credential);
  }

  current(): ResolvedModelsellCredential | null {
    return this.storage.getStore() || null;
  }

  shouldSkipPlatformBilling(userId?: number): boolean {
    const credential = this.current();
    return Boolean(credential && (!userId || Number(userId) === Number(credential.ownerUserId)));
  }
}
