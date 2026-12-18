import { approvedCredentialTarget } from '@/common/utils/approvedCredentialTarget';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import { Repository } from 'typeorm';
import { createPublicOnlyAgents, normalizePublicHttpTarget, normalizeTrustedHttpTarget } from '@/common/utils/publicHttpTarget';
import { MODELSELL_BASE_URL } from './modelsell.constants';
import { ModelsellCredentialEntity } from './modelsell-credential.entity';
import { decryptModelsellApiKey, encryptModelsellApiKey } from './modelsell-crypto';
import { SaveModelsellCredentialDto } from './dto/save-modelsell-credential.dto';

export interface ResolvedModelsellCredential {
  enabled: true;
  ownerUserId: number;
  credentialId: number;
  apiKey: string;
  baseUrl: string;
  supplierGroup?: string;
}

export type ModelsellExecutionMode = 'modelsell_key' | 'platform_subscription';

@Injectable()
export class ModelsellCredentialService {
  constructor(
    @InjectRepository(ModelsellCredentialEntity)
    private readonly credentialRepo: Repository<ModelsellCredentialEntity>,
  ) {}

  async normalizeAndValidateBaseUrl(input: string, trustedSsoOrigin = false) {
    const approved = approvedCredentialTarget(input, 'modelsell');
    const normalized = trustedSsoOrigin ? normalizeTrustedHttpTarget(approved) : await normalizePublicHttpTarget(approved);
    return normalized.replace(/\/v1$/i, '');
  }

  async getStatus(userId: number) {
    const credential = await this.credentialRepo.findOne({ where: { userId } });
    const enabled = Boolean(credential?.enabled && credential?.encryptedApiKey);
    return {
      baseUrl: credential?.baseUrl || MODELSELL_BASE_URL,
      enabled,
      executionMode: enabled ? 'modelsell_key' : 'platform_subscription',
      hasApiKey: Boolean(credential?.encryptedApiKey),
      maskedApiKey: credential?.apiKeyLastFour ? `••••${credential.apiKeyLastFour}` : '',
      updatedAt: credential?.updatedAt || null,
      supplierSelectionSupported: credential?.source === 'modelsell_sso' && Boolean(credential.encryptedManagementToken && credential.managementWorkspaceId > 0),
      supplierGroup: credential?.supplierGroup || '',
      supplierAuthorizationRequired: credential?.source === 'modelsell_sso' && !credential.encryptedManagementToken,
      managementWorkspaceId: credential?.managementWorkspaceId || 0,
    };
  }

  async setExecutionMode(userId: number, mode: ModelsellExecutionMode) {
    const credential = await this.credentialRepo.findOne({ where: { userId } });
    if (mode === 'modelsell_key' && !credential?.encryptedApiKey) {
      throw new HttpException('请先配置自有 API Key，再切换到自有 KEY 模式', HttpStatus.BAD_REQUEST);
    }
    if (!credential) return this.getStatus(userId);
    await this.credentialRepo.update({ userId }, { enabled: mode === 'modelsell_key' });
    return this.getStatus(userId);
  }

  async save(userId: number, input: SaveModelsellCredentialDto) {
    let credential = await this.credentialRepo.findOne({ where: { userId } });
    const existingId = credential?.id;
    const previousBaseUrl = credential?.baseUrl;
    let resetSupplier = false;
    const apiKey = String(input.apiKey || '').trim();
    const baseUrlInput = String(input.baseUrl || credential?.baseUrl || MODELSELL_BASE_URL).trim();
    const baseUrl = baseUrlInput === MODELSELL_BASE_URL ? MODELSELL_BASE_URL : await this.normalizeAndValidateBaseUrl(baseUrlInput);
    if (!credential && !apiKey) throw new HttpException('请先填写自有 API Key', HttpStatus.BAD_REQUEST);
    if (!credential) credential = this.credentialRepo.create({ userId } as ModelsellCredentialEntity);
    if (credential.baseUrl && credential.baseUrl !== baseUrl) {
      if (!apiKey) throw new HttpException('更换上游时请重新提供该地址的 API Key', HttpStatus.BAD_REQUEST);
      credential.source = 'manual';
      credential.supplierGroup = '';
      resetSupplier = true;
    }
    credential.baseUrl = baseUrl;
    if (apiKey) {
      credential.encryptedApiKey = encryptModelsellApiKey(apiKey);
      credential.apiKeyLastFour = apiKey.slice(-4);
      credential.source = 'manual';
      credential.supplierGroup = '';
      resetSupplier = true;
    }
    credential.enabled = Boolean(input.enabled);
    if (existingId) {
      const changed = await this.credentialRepo.update({ id: existingId, userId, baseUrl: previousBaseUrl }, {
        baseUrl: credential.baseUrl, enabled: credential.enabled,
        ...(resetSupplier ? { source: 'manual' as const, supplierGroup: '', encryptedManagementToken: null, managementWorkspaceId: 0 } : {}),
        ...(apiKey ? { encryptedApiKey: credential.encryptedApiKey, apiKeyLastFour: credential.apiKeyLastFour, source: 'manual' as const } : {}),
      });
      if (changed?.affected === 0) throw new HttpException('凭据已被更新，请刷新后重试', HttpStatus.CONFLICT);
    } else {
      await this.credentialRepo.save(credential);
    }
    return this.getStatus(userId);
  }

  async syncSsoManaged(userId: number, apiKeyInput: string, baseUrlInput = MODELSELL_BASE_URL, management?: { token: string; workspaceId: number }) {
    const apiKey = String(apiKeyInput || '').trim();
    if (!apiKey) throw new HttpException('本站点登录未返回可用 API Key', HttpStatus.BAD_GATEWAY);

    let credential = await this.credentialRepo.findOne({ where: { userId } });
    if (credential && credential.source !== 'modelsell_sso') return this.getStatus(userId);
    const isNewCredential = !credential;
    if (!credential) credential = this.credentialRepo.create({ userId } as ModelsellCredentialEntity);

    const baseUrl = baseUrlInput === MODELSELL_BASE_URL ? MODELSELL_BASE_URL : await this.normalizeAndValidateBaseUrl(baseUrlInput, true);
    const originChanged = credential.baseUrl !== baseUrl;
    if (originChanged) credential.supplierGroup = '';
    if (originChanged) { credential.encryptedManagementToken = null; credential.managementWorkspaceId = 0; }
    if (management) {
      if (!management.token?.startsWith('nap_') || !Number.isSafeInteger(management.workspaceId) || management.workspaceId <= 0) throw new HttpException('工作区管理授权无效', HttpStatus.BAD_GATEWAY);
      credential.encryptedManagementToken = encryptModelsellApiKey(management.token);
      credential.managementWorkspaceId = management.workspaceId;
    }
    credential.baseUrl = baseUrl;
    credential.encryptedApiKey = encryptModelsellApiKey(apiKey);
    credential.apiKeyLastFour = apiKey.slice(-4);
    if (isNewCredential) credential.enabled = true;
    credential.source = 'modelsell_sso';
    if (isNewCredential) {
      await this.credentialRepo.save(credential);
    } else {
      await this.credentialRepo.update({ id: credential.id, userId, source: 'modelsell_sso' }, {
        baseUrl, encryptedApiKey: credential.encryptedApiKey, apiKeyLastFour: credential.apiKeyLastFour,
        ...(originChanged ? { supplierGroup: '' } : {}),
        ...((management || originChanged) ? { encryptedManagementToken: credential.encryptedManagementToken, managementWorkspaceId: credential.managementWorkspaceId } : {}),
      });
    }
    return this.getStatus(userId);
  }

  async remove(userId: number) {
    await this.credentialRepo.delete({ userId });
    return this.getStatus(userId);
  }

  async hasSsoManagementGrant(userId: number, token: string, workspaceId: number): Promise<boolean> {
    const credential = await this.credentialRepo.findOne({ where: { userId } });
    return Boolean(credential?.source === 'modelsell_sso' && credential.encryptedManagementToken && credential.managementWorkspaceId === workspaceId && decryptModelsellApiKey(credential.encryptedManagementToken) === token);
  }

  async resolveEnabled(ownerUserId: number): Promise<ResolvedModelsellCredential | null> {
    const credential = await this.credentialRepo.findOne({ where: { userId: ownerUserId } });
    if (!credential?.enabled || !credential.encryptedApiKey) return null;
    const configuredBaseUrl = credential.baseUrl || MODELSELL_BASE_URL;
    return {
      enabled: true,
      ownerUserId,
      credentialId: credential.id,
      ...(credential.source === 'modelsell_sso' ? { supplierGroup: credential.supplierGroup || '' } : {}),
      apiKey: decryptModelsellApiKey(credential.encryptedApiKey),
      baseUrl:
        configuredBaseUrl === MODELSELL_BASE_URL
          ? MODELSELL_BASE_URL
          : await this.normalizeAndValidateBaseUrl(configuredBaseUrl, credential.source === 'modelsell_sso'),
    };
  }

  async testConnection(userId: number) {
    const credential = await this.credentialRepo.findOne({ where: { userId } });
    if (!credential?.enabled || credential.deletedAt || !credential.encryptedApiKey) {
      throw new HttpException('请先保存并启用自有 API Key', HttpStatus.BAD_REQUEST);
    }
    const configuredBaseUrl = credential.baseUrl || MODELSELL_BASE_URL;
    const baseUrl =
      configuredBaseUrl === MODELSELL_BASE_URL
        ? MODELSELL_BASE_URL
        : await this.normalizeAndValidateBaseUrl(configuredBaseUrl, credential.source === 'modelsell_sso');
    const startedAt = Date.now();
    try {
      await axios.post(
        `${baseUrl}/v1/chat/completions`,
        { model: 'gpt-5.4-mini', messages: [{ role: 'user', content: 'Reply with OK.' }], max_tokens: 2, temperature: 0 },
        {
          headers: { Authorization: `Bearer ${decryptModelsellApiKey(credential.encryptedApiKey)}` },
          timeout: 15000,
          maxRedirects: 0,
          ...(credential.source === 'modelsell_sso' ? {} : createPublicOnlyAgents()),
        },
      );
      return { ok: true, latencyMs: Date.now() - startedAt };
    } catch (error) {
      const message = error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || '模型服务连接失败';
      throw new HttpException(message, error?.response?.status || HttpStatus.BAD_GATEWAY);
    }
  }
}
