import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { approvedCredentialTarget } from '@/common/utils/approvedCredentialTarget';
import axios from 'axios';
import { createHash } from 'crypto';
import { Repository } from 'typeorm';
import { ModelsellIdentityEntity } from '../auth/modelsell-identity.entity';
import { normalizeProxySiteOrigin, parseNewApiProxySites, proxySiteOriginsMatch } from '../auth/new-api-proxy-sites';
import { GlobalConfigService } from '../globalConfig/globalConfig.service';
import { ModelsellCredentialEntity } from './modelsell-credential.entity';
import { ModelsellCredentialService } from './modelsell-credential.service';
import { decryptModelsellApiKey } from './modelsell-crypto';
import { MODELSELL_ROUTING_STRATEGIES } from './modelsell.constants';

@Injectable()
export class ModelsellSupplierService {
  constructor(
    @InjectRepository(ModelsellCredentialEntity) private readonly credentialRepo: Repository<ModelsellCredentialEntity>,
    @InjectRepository(ModelsellIdentityEntity) private readonly identityRepo: Repository<ModelsellIdentityEntity>,
    private readonly credentialService: ModelsellCredentialService,
    private readonly configService: GlobalConfigService,
  ) {}

  private async authorization(userId: number, credentialRepo = this.credentialRepo, lock = false) {
    const credential = await credentialRepo.findOne({ where: { userId }, ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}) });
    if (credential?.source !== 'modelsell_sso' || !credential.encryptedManagementToken || !(credential.managementWorkspaceId > 0)) {
      throw new HttpException('请通过 ModelSell 账户授权登录后选择供应商；手动 Key 不具备账户管理权限', HttpStatus.FORBIDDEN);
    }
    // Only server-configured origins may receive a management credential. A
    // user-supplied API base URL must never become a management endpoint.
    const origin = normalizeProxySiteOrigin(credential.baseUrl);
    const primaryOrigin = normalizeProxySiteOrigin(process.env.MODELSELL_SSO_BASE_URL);
    const primarySecret = String(process.env.MODELSELL_SSO_CLIENT_SECRET || '').trim();
    const sites = parseNewApiProxySites(await this.configService.getConfigs(['newApiProxySites']));
    if (primaryOrigin && primarySecret) sites.unshift({ name: 'ModelSell', origin: primaryOrigin, authorizationCode: primarySecret });
    const site = sites.find((item) => item.origin === origin) || sites.find((item) => proxySiteOriginsMatch(item.origin, origin));
    // Embedded agents exchange tickets at a main site, but the resulting
    // identity and workspace grant belong to the exact agent origin.
    if (!site) {
      const agents = (process.env.OPENFLOWER_MODELSELL_AGENT_ORIGINS || '').split(',').map(value => value.trim());
      if (!sites.length || !origin.startsWith('https://') || !agents.includes(origin)) {
        throw new HttpException('当前站点尚未配置供应商授权，请联系站点管理员', HttpStatus.FORBIDDEN);
      }
    }
    const issuerOrigin = site ? site.origin : origin;
    const identity = await this.identityRepo.findOne({ where: { userId, issuerOrigin } });
    if (!identity || (!site && (identity.issuerOrigin !== origin || !/^[a-f0-9]{64}$/.test(identity.modelsellUserId)))) {
      throw new HttpException('当前账户缺少匹配的 ModelSell 登录身份，请重新授权登录', HttpStatus.FORBIDDEN);
    }
    return {
      credential, identity, origin: approvedCredentialTarget(origin, 'modelsell'),
      options: { headers: {
        Authorization: `Bearer ${decryptModelsellApiKey(credential.encryptedManagementToken)}`,
      }, timeout: 15000, maxRedirects: 0, maxContentLength: 8 * 1024 * 1024 },
    };
  }

  private async catalog(auth: Awaited<ReturnType<ModelsellSupplierService['authorization']>>) {
    const response = await axios.get(`${auth.origin}/api/integrations/openmosaic/suppliers`, auth.options);
    const data = response.data?.data;
    const accountId = data?.account_id;
    const scopedId = createHash('sha256').update(`${auth.identity.issuerOrigin}\0${accountId}`).digest('hex');
    if (!response.data?.success || !Number.isSafeInteger(accountId) || accountId <= 0 || data?.workspace_id !== auth.credential.managementWorkspaceId || !Array.isArray(data?.suppliers) || typeof data?.selected_group !== 'string') {
      throw new HttpException('ModelSell 供应商接口暂不可用，请稍后重试', HttpStatus.BAD_GATEWAY);
    }
    if (auth.identity.modelsellUserId !== scopedId && auth.identity.modelsellUserId !== String(accountId)) {
      throw new HttpException('ModelSell 凭据与当前登录账户不匹配，请重新授权', HttpStatus.FORBIDDEN);
    }
    // The browser needs neither the upstream account ID nor any credentials.
    const suppliers = data.suppliers.map((supplier) => {
      if (typeof supplier?.group !== 'string' || !supplier.group || !Array.isArray(supplier.models)) {
        throw new HttpException('ModelSell 供应商数据无效', HttpStatus.BAD_GATEWAY);
      }
      return {
        group: supplier.group,
        description: typeof supplier.description === 'string' ? supplier.description : '',
        models: supplier.models.map((price) => {
          if (typeof price?.model !== 'string' || !['USD/1M tokens', 'USD/request', 'USD/image', 'dynamic'].includes(price.unit)) {
            throw new HttpException('ModelSell 模型价格数据无效', HttpStatus.BAD_GATEWAY);
          }
          const prices: Record<string, number> = {};
          for (const field of ['input_price', 'output_price', 'request_price', 'image_price']) {
            if (price[field] !== undefined) {
              if (typeof price[field] !== 'number' || !Number.isFinite(price[field]) || price[field] < 0) throw new HttpException('ModelSell 模型价格数据无效', HttpStatus.BAD_GATEWAY);
              prices[field] = price[field];
            }
          }
          return { model: price.model, unit: price.unit, ...prices };
        }),
      };
    });
    const selectedRoutingStrategy = data.selected_routing_strategy ?? '';
    const rawStrategies = data.routing_strategies ?? [];
    if (typeof selectedRoutingStrategy !== 'string' || !Array.isArray(rawStrategies)) throw new HttpException('ModelSell 路由策略数据无效', HttpStatus.BAD_GATEWAY);
    const seen = new Set<string>();
    const routingStrategies = rawStrategies.map((item) => {
      if (!MODELSELL_ROUTING_STRATEGIES.includes(item?.strategy) || seen.has(item.strategy) || typeof item.name !== 'string' || !item.name.trim() || typeof item.description !== 'string') throw new HttpException('ModelSell 路由策略数据无效', HttpStatus.BAD_GATEWAY);
      seen.add(item.strategy);
      return { strategy: item.strategy as typeof MODELSELL_ROUTING_STRATEGIES[number], name: item.name, description: item.description };
    });
    if (selectedRoutingStrategy && (data.selected_group !== 'auto' || !seen.has(selectedRoutingStrategy))) throw new HttpException('ModelSell 路由策略数据无效', HttpStatus.BAD_GATEWAY);
    return { selectedGroup: data.selected_group as string, selectedRoutingStrategy, routingStrategies, suppliers };
  }

  private fail(error: any): never {
    if (error instanceof HttpException) throw error;
    // Axios errors can include request headers and secrets. Never relay them.
    const status = [401, 403].includes(error?.response?.status) ? HttpStatus.FORBIDDEN : HttpStatus.BAD_GATEWAY;
    throw new HttpException(status === HttpStatus.FORBIDDEN ? 'ModelSell 授权已失效或无权使用该供应商，请重新授权' : 'ModelSell 供应商服务暂不可用，请稍后重试', status);
  }

  async list(userId: number) {
    try {
      return await this.credentialRepo.manager.transaction(async (manager) => {
        const repo = manager.getRepository(ModelsellCredentialEntity);
        const auth = await this.authorization(userId, repo, true);
        const catalog = await this.catalog(auth);
        if ((auth.credential.supplierGroup || '') !== catalog.selectedGroup) {
          await repo.update({ id: auth.credential.id, userId }, { supplierGroup: catalog.selectedGroup });
        }
        return catalog;
      });
    } catch (error) { this.fail(error); }
  }

  async select(userId: number, group: string, routingStrategy?: string) {
    if (typeof group !== 'string' || !group || group.trim() !== group || [...group].length > 128) {
      throw new HttpException('供应商分组无效', HttpStatus.BAD_REQUEST);
    }
    if (routingStrategy !== undefined && (group !== 'auto' || !MODELSELL_ROUTING_STRATEGIES.includes(routingStrategy as any))) throw new HttpException('智能路由策略无效', HttpStatus.BAD_REQUEST);
    try {
      // Serialize per-account selection across API instances, including the
      // upstream write, so concurrent tabs cannot persist the wrong price/group.
      await this.credentialRepo.manager.transaction(async (manager) => {
        const repo = manager.getRepository(ModelsellCredentialEntity);
        const auth = await this.authorization(userId, repo, true);
        const catalog = await this.catalog(auth); // Verify SSO identity before any write.
        if (!catalog.suppliers.some((item) => item.group === group)) throw new HttpException('无权使用该供应商分组', HttpStatus.FORBIDDEN);
        if (routingStrategy && !catalog.routingStrategies.some((item) => item.strategy === routingStrategy)) throw new HttpException('当前站点暂不支持该智能路由策略', HttpStatus.BAD_REQUEST);
        const response = await axios.post(`${auth.origin}/api/integrations/openmosaic/supplier`, { group, ...(routingStrategy ? { routing_strategy: routingStrategy } : {}) }, auth.options);
        if (!response.data?.success || response.data?.data?.selected_group !== group || (response.data?.data?.selected_routing_strategy ?? '') !== (routingStrategy || '')) throw new HttpException('ModelSell 未确认供应商切换', HttpStatus.BAD_GATEWAY);
        await repo.update({ id: auth.credential.id, userId }, { supplierGroup: group });
      });
      return { ...await this.credentialService.getStatus(userId), supplierRoutingStrategy: routingStrategy || '' };
    } catch (error) { this.fail(error); }
  }
}
