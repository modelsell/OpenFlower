import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ModelsellCredentialService } from './modelsell-credential.service';
import { ModelsellExecutionContext } from './modelsell-context';

export const MODELSELL_JOB_OWNER_FIELD = 'modelsellOwnerUserId';
export const MODELSELL_JOB_SUPPLIER_FIELD = 'modelsellSupplierGroup';

@Injectable()
export class ModelsellJobRunner {
  constructor(
    private readonly credentialService: ModelsellCredentialService,
    private readonly context: ModelsellExecutionContext,
  ) {}

  decorate<T extends Record<string, any>>(data: T): T {
    const credential = this.context.current();
    // Credential ownership is server metadata, never caller-supplied job data.
    const cleanData = { ...data };
    delete cleanData[MODELSELL_JOB_OWNER_FIELD];
    delete cleanData[MODELSELL_JOB_SUPPLIER_FIELD];
    return credential ? {
      ...cleanData, [MODELSELL_JOB_OWNER_FIELD]: credential.ownerUserId,
      ...(credential.supplierGroup !== undefined ? { [MODELSELL_JOB_SUPPLIER_FIELD]: credential.supplierGroup } : {}),
    } : cleanData;
  }

  assertCurrentCredential(): void {
    if (!this.context.current()) {
      throw new HttpException('请先启用自有 KEY 模式并配置 API Key；图片任务不会回退到平台', HttpStatus.BAD_GATEWAY);
    }
  }

  hasCurrentCredential(): boolean {
    return Boolean(this.context.current());
  }

  async run<T>(data: Record<string, any>, callback: () => Promise<T>): Promise<T> {
    const ownerUserId = Number(data?.[MODELSELL_JOB_OWNER_FIELD]);
    if (!ownerUserId) return callback();
    return this.runForOwner(ownerUserId, callback, true, data[MODELSELL_JOB_SUPPLIER_FIELD]);
  }

  async runForOwner<T>(ownerUserId: number, callback: () => Promise<T>, failClosed = true, expectedGroup?: string): Promise<T> {
    const credential = await this.credentialService.resolveEnabled(ownerUserId);
    if (!credential) {
      if (!failClosed) return callback();
      throw new HttpException('自有 KEY 模式已关闭或 API Key 已删除，任务不会回退到平台', HttpStatus.BAD_GATEWAY);
    }
    if (expectedGroup !== undefined && credential.supplierGroup !== expectedGroup) {
      throw new HttpException('供应商分组已变化，请按新价格重新提交任务', HttpStatus.CONFLICT);
    }
    return this.context.run(credential, callback);
  }
}
