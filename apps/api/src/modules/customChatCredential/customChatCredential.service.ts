import { approvedCredentialTarget } from '@/common/utils/approvedCredentialTarget';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import { Repository } from 'typeorm';
import { createPublicOnlyAgents, normalizePublicHttpTarget } from '@/common/utils/publicHttpTarget';
import { decryptModelsellApiKey, encryptModelsellApiKey } from '../modelsell/modelsell-crypto';
import { CustomChatCredentialEntity } from './customChatCredential.entity';
import { SaveCustomChatCredentialDto } from './dto/saveCustomChatCredential.dto';

export interface ResolvedCustomChatCredential {
  userId: number;
  apiKey: string;
  baseUrl: string;
}

@Injectable()
export class CustomChatCredentialService {
  constructor(
    @InjectRepository(CustomChatCredentialEntity)
    private readonly credentialRepo: Repository<CustomChatCredentialEntity>,
  ) {}

  async normalizeAndValidateBaseUrl(input: string) {
    return normalizePublicHttpTarget(approvedCredentialTarget(input, 'custom'));
  }

  async getStatus(userId: number) {
    const credential = await this.credentialRepo.findOne({ where: { userId } });
    return {
      baseUrl: credential?.baseUrl || '',
      enabled: Boolean(credential?.enabled),
      hasApiKey: Boolean(credential?.encryptedApiKey),
      maskedApiKey: credential?.apiKeyLastFour ? `••••${credential.apiKeyLastFour}` : '',
      updatedAt: credential?.updatedAt || null,
    };
  }

  async save(userId: number, input: SaveCustomChatCredentialDto) {
    const baseUrl = await this.normalizeAndValidateBaseUrl(input.baseUrl);
    const apiKey = String(input.apiKey || '').trim();
    let credential = await this.credentialRepo.findOne({ where: { userId } });
    if (!credential && !apiKey) throw new HttpException('请先填写 API Key', HttpStatus.BAD_REQUEST);
    if (credential && credential.baseUrl !== baseUrl && !apiKey) {
      throw new HttpException('更换上游时请重新提供该地址的 API Key', HttpStatus.BAD_REQUEST);
    }
    const existingId = credential?.id;
    const previousBaseUrl = credential?.baseUrl;
    if (!credential) credential = this.credentialRepo.create({ userId } as CustomChatCredentialEntity);
    credential.baseUrl = baseUrl;
    if (apiKey) {
      credential.encryptedApiKey = encryptModelsellApiKey(apiKey);
      credential.apiKeyLastFour = apiKey.slice(-4);
    }
    credential.enabled = Boolean(input.enabled);
    if (existingId) {
      const changed = await this.credentialRepo.update({ id: existingId, userId, baseUrl: previousBaseUrl }, {
        baseUrl, enabled: credential.enabled,
        ...(apiKey ? { encryptedApiKey: credential.encryptedApiKey, apiKeyLastFour: credential.apiKeyLastFour } : {}),
      });
      if (changed?.affected === 0) throw new HttpException('凭据已被更新，请刷新后重试', HttpStatus.CONFLICT);
    } else {
      await this.credentialRepo.save(credential);
    }
    return this.getStatus(userId);
  }

  async remove(userId: number) {
    await this.credentialRepo.delete({ userId });
    return this.getStatus(userId);
  }

  async resolveEnabled(userId: number): Promise<ResolvedCustomChatCredential | null> {
    const credential = await this.credentialRepo.findOne({ where: { userId } });
    if (!credential?.enabled || credential.deletedAt || !credential.encryptedApiKey || !credential.baseUrl) return null;
    return {
      userId,
      apiKey: decryptModelsellApiKey(credential.encryptedApiKey),
      baseUrl: await this.normalizeAndValidateBaseUrl(credential.baseUrl),
    };
  }

  async testConnection(userId: number, model: string) {
    const credential = await this.resolveEnabled(userId);
    if (!credential) throw new HttpException('请先保存并启用自定义 API', HttpStatus.BAD_REQUEST);
    const target = credential.baseUrl.includes('/chat/completions')
      ? credential.baseUrl
      : `${credential.baseUrl.replace(/\/v1$/, '')}/v1/chat/completions`;
    const startedAt = Date.now();
    try {
      await axios.post(target, {
        model: String(model || '').trim(),
        messages: [{ role: 'user', content: 'Reply with OK.' }],
        max_tokens: 2,
        temperature: 0,
      }, {
        headers: { Authorization: `Bearer ${credential.apiKey}` },
        timeout: 15000,
        maxRedirects: 0,
        ...createPublicOnlyAgents(),
      });
      return { ok: true, latencyMs: Date.now() - startedAt };
    } catch (error) {
      const message = error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || '自定义 API 连接失败';
      throw new HttpException(message, error?.response?.status || HttpStatus.BAD_GATEWAY);
    }
  }
}
