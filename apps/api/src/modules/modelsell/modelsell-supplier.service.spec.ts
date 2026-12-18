import axios from 'axios';
import { createHash } from 'crypto';
import { ModelsellSupplierService } from './modelsell-supplier.service';
import { encryptModelsellApiKey } from './modelsell-crypto';

describe('ModelsellSupplierService account isolation', () => {
  let credential: any;
  let identity: any;
  let repo: any;
  let service: ModelsellSupplierService;
  let status: any;
  let get: jest.SpyInstance;
  let post: jest.SpyInstance;

  beforeEach(() => {
    process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
    process.env.MODELSELL_SSO_BASE_URL = 'https://www.modelsell.com';
    process.env.MODELSELL_SSO_CLIENT_SECRET = 'server-only-secret';
    credential = { id: 3, userId: 42, baseUrl: 'https://www.modelsell.com', encryptedApiKey: encryptModelsellApiKey('sk-user42'), encryptedManagementToken: encryptModelsellApiKey('nap_user42'), managementWorkspaceId: 9, source: 'modelsell_sso' };
    identity = { userId: 42, issuerOrigin: credential.baseUrl, modelsellUserId: createHash('sha256').update(`${credential.baseUrl}\0${123}`).digest('hex') };
    repo = {
      findOne: jest.fn(async ({ where }) => where.userId === credential?.userId ? credential : null),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      manager: { transaction: jest.fn(async callback => callback({ getRepository: () => repo })) },
    };
    status = { getStatus: jest.fn().mockResolvedValue({ supplierGroup: 'supplier-a' }) };
    service = new ModelsellSupplierService(repo, { findOne: jest.fn(async ({ where }) => where.userId === identity?.userId && where.issuerOrigin === identity?.issuerOrigin ? identity : null) } as any, status, { getConfigs: jest.fn().mockResolvedValue('') } as any);
    get = jest.spyOn(axios, 'get').mockResolvedValue({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', suppliers: [{ group: 'supplier-a', description: 'A', models: [] }] } } });
    post = jest.spyOn(axios, 'post').mockResolvedValue({ data: { success: true, data: { selected_group: 'supplier-a' } } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY;
    delete process.env.MODELSELL_SSO_BASE_URL;
    delete process.env.MODELSELL_SSO_CLIENT_SECRET;
  });

  it('uses the current user credential and returns only supplier data', async () => {
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', api_key: 'never-return', suppliers: [{ group: 'supplier-a', description: 'A', models: [], api_key: 'never-return' }] } } });
    const result = await service.list(42);
    expect(get).toHaveBeenCalledWith('https://www.modelsell.com/api/integrations/openmosaic/suppliers', expect.objectContaining({
      headers: { Authorization: 'Bearer nap_user42' }, maxRedirects: 0,
    }));
    expect(result).toEqual({ selectedGroup: 'auto', selectedRoutingStrategy: '', routingStrategies: [], suppliers: [{ group: 'supplier-a', description: 'A', models: [] }] });
    expect(JSON.stringify(result)).not.toMatch(/sk-user42|nap_user42|server-only-secret|account_id|never-return/);
  });

  it('keeps per-image prices alongside the existing billing units', async () => {
    const models = [
      { model: 'text', unit: 'USD/1M tokens', input_price: 1, output_price: 2 },
      { model: 'video', unit: 'USD/request', request_price: 0.5 },
      { model: 'image', unit: 'USD/image', image_price: 0.04 },
      { model: 'free-image', unit: 'USD/image', image_price: 0 },
      { model: 'dynamic-video', unit: 'dynamic' },
    ];
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', suppliers: [{ group: 'supplier-a', models }] } } });

    const catalog = await service.list(42);

    expect(catalog.suppliers[0].models).toEqual(models);
  });

  it.each([-0.04, '0.04', Infinity, null])('rejects invalid per-image prices (%p)', async imagePrice => {
    const models = [{ model: 'image', unit: 'USD/image', image_price: imagePrice }];
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', suppliers: [{ group: 'supplier-a', models }] } } });

    await expect(service.list(42)).rejects.toThrow('ModelSell 模型价格数据无效');
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('cannot read another local user credential', async () => {
    await expect(service.list(7)).rejects.toThrow('授权登录');
    expect(get).not.toHaveBeenCalled();
  });

  it('synchronizes externally changed routing under the same account lock used for selection', async () => {
    credential.supplierGroup = 'supplier-a';
    const result = await service.list(42);
    expect(result.selectedGroup).toBe('auto');
    expect(repo.findOne).toHaveBeenCalledWith({ where: { userId: 42 }, lock: { mode: 'pessimistic_write' } });
    expect(repo.update).toHaveBeenCalledWith({ id: 3, userId: 42 }, { supplierGroup: 'auto' });
    expect(post).not.toHaveBeenCalled();
  });

  it('never synchronizes routing for a mismatched workspace', async () => {
    credential.managementWorkspaceId = 99;
    await expect(service.list(42)).rejects.toThrow('暂不可用');
    expect(repo.update).not.toHaveBeenCalled();
  });

  it.each(['manual', undefined])('rejects %s credentials for account management', async source => {
    credential.source = source;
    await expect(service.select(42, 'supplier-a')).rejects.toThrow('授权登录');
    expect(post).not.toHaveBeenCalled();
  });

  it('never sends the management token to a user-chosen host', async () => {
    credential.baseUrl = 'https://attacker.example';
    await expect(service.list(42)).rejects.toThrow('尚未配置');
    expect(get).not.toHaveBeenCalled();
  });

  it('requires an operator-approved credential origin for supplier requests in production', async () => {
    credential.baseUrl = 'https://custom.example';
    identity.issuerOrigin = credential.baseUrl;
    jest.replaceProperty(process, 'env', {
      ...process.env,
      NODE_ENV: 'production',
      MODELSELL_SSO_BASE_URL: credential.baseUrl,
      OPENFLOWER_MODELSELL_ORIGINS: '',
    });
    await expect(service.list(42)).rejects.toThrow('上游地址未经站点批准');
    expect(get).not.toHaveBeenCalled();
  });

  describe('supplier grants inherited from a configured SSO deployment', () => {
    const origin = 'https://agent.example';

    beforeEach(() => {
      jest.replaceProperty(process, 'env', {
        ...process.env,
        NODE_ENV: 'production',
        OPENFLOWER_MODELSELL_ORIGINS: `https://other.example, ${origin}`,
        OPENFLOWER_MODELSELL_AGENT_ORIGINS: `https://other.example, ${origin}`,
      });
      credential.baseUrl = origin;
      identity.issuerOrigin = origin;
      identity.modelsellUserId = createHash('sha256').update(`${origin}\0${123}`).digest('hex');
    });

    it('reads and selects through the agent using only its workspace grant', async () => {
      const options = expect.objectContaining({ headers: { Authorization: 'Bearer nap_user42' }, maxRedirects: 0 });
      await expect(service.list(42)).resolves.toMatchObject({ selectedGroup: 'auto' });
      await expect(service.select(42, 'supplier-a')).resolves.toMatchObject({ supplierGroup: 'supplier-a' });
      expect(get).toHaveBeenCalledTimes(2);
      expect(get).toHaveBeenNthCalledWith(1, `${origin}/api/integrations/openmosaic/suppliers`, options);
      expect(get).toHaveBeenNthCalledWith(2, `${origin}/api/integrations/openmosaic/suppliers`, options);
      expect(post).toHaveBeenCalledTimes(1);
      expect(post).toHaveBeenCalledWith(`${origin}/api/integrations/openmosaic/supplier`, { group: 'supplier-a' }, options);
    });

    it.each([
      { reason: 'missing credential approval', change: () => { delete process.env.OPENFLOWER_MODELSELL_ORIGINS; } },
      { reason: 'missing agent approval', change: () => { delete process.env.OPENFLOWER_MODELSELL_AGENT_ORIGINS; } },
      { reason: 'only a www alias approved', change: () => { process.env.OPENFLOWER_MODELSELL_AGENT_ORIGINS = 'https://www.agent.example'; } },
      { reason: 'an HTTP origin on both lists', change: () => {
        credential.baseUrl = 'http://agent.example';
        identity.issuerOrigin = credential.baseUrl;
        process.env.OPENFLOWER_MODELSELL_ORIGINS = credential.baseUrl;
        process.env.OPENFLOWER_MODELSELL_AGENT_ORIGINS = credential.baseUrl;
      } },
      { reason: 'no active SSO site', change: () => { delete process.env.MODELSELL_SSO_CLIENT_SECRET; } },
      { reason: 'another issuer', change: () => { identity.issuerOrigin = 'https://www.modelsell.com'; } },
      { reason: 'legacy account ID', change: () => { identity.modelsellUserId = '123'; } },
      { reason: 'noncanonical scoped ID', change: () => { identity.modelsellUserId = 'A'.repeat(64); } },
    ])('sends no credentials with $reason', async ({ change }) => {
      change();
      await expect(service.select(42, 'supplier-a')).rejects.toThrow();
      expect(get).not.toHaveBeenCalled();
      expect(post).not.toHaveBeenCalled();
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  it('requires the immutable SSO identity to match the remote key owner before changing routing', async () => {
    identity.modelsellUserId = 'someone-else';
    await expect(service.select(42, 'supplier-a')).rejects.toThrow('当前登录账户不匹配');
    expect(post).not.toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('rejects a management grant for a different workspace before performing any write', async () => {
    credential.managementWorkspaceId = 99;
    await expect(service.select(42, 'supplier-a')).rejects.toThrow('暂不可用');
    expect(post).not.toHaveBeenCalled();
  });

  it('does not forward user-selected unauthorized groups', async () => {
    await expect(service.select(42, 'admin-only')).rejects.toThrow('无权');
    expect(post).not.toHaveBeenCalled();
  });

  it('serializes selection and only writes the current account supplier field', async () => {
    await expect(service.select(42, 'supplier-a')).resolves.toEqual({ supplierGroup: 'supplier-a', supplierRoutingStrategy: '' });
    expect(repo.findOne).toHaveBeenCalledWith({ where: { userId: 42 }, lock: { mode: 'pessimistic_write' } });
    expect(post).toHaveBeenCalledWith('https://www.modelsell.com/api/integrations/openmosaic/supplier', { group: 'supplier-a' }, expect.anything());
    expect(repo.update).toHaveBeenCalledWith({ id: 3, userId: 42 }, { supplierGroup: 'supplier-a' });
    expect(status.getStatus).toHaveBeenCalledWith(42);
  });

  it('does not persist a group when the remote switch fails or loses authorization', async () => {
    post.mockRejectedValue({ response: { status: 403 }, message: 'secret sk-user42 server-only-secret' });
    await expect(service.select(42, 'supplier-a')).rejects.toThrow('授权已失效');
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('sanitizes upstream errors so credential-bearing Axios details cannot escape', async () => {
    get.mockRejectedValue(new Error('sk-user42 server-only-secret'));
    await expect(service.list(42)).rejects.toThrow('暂不可用');
  });
  it('round-trips an advertised routing strategy while keeping the auto group', async () => {
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', selected_routing_strategy: 'smart_auto', routing_strategies: [{ strategy: 'price_first', name: '价格优先', description: '优先低成本' }, { strategy: 'smart_auto', name: '智能自动', description: '综合平衡' }], suppliers: [{ group: 'auto', description: '智能路由', models: [] }] } } });
    post.mockResolvedValueOnce({ data: { success: true, data: { selected_group: 'auto', selected_routing_strategy: 'price_first' } } });
    status.getStatus.mockResolvedValueOnce({ supplierGroup: 'auto' });
    await expect(service.select(42, 'auto', 'price_first')).resolves.toEqual({ supplierGroup: 'auto', supplierRoutingStrategy: 'price_first' });
    expect(post).toHaveBeenCalledWith('https://www.modelsell.com/api/integrations/openmosaic/supplier', { group: 'auto', routing_strategy: 'price_first' }, expect.anything());
    expect(repo.update).toHaveBeenCalledWith({ id: 3, userId: 42 }, { supplierGroup: 'auto' });
  });

  it.each([['auto', 'unknown'], ['supplier-a', 'price_first'], ['auto', null], ['auto', '']])('rejects an invalid route combination %s / %s before sending credentials', async (group, strategy) => {
    await expect(service.select(42, group, strategy as any)).rejects.toThrow('智能路由策略无效');
    expect(get).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });

  it('does not offer strategy writes against an older or unsupported upstream', async () => {
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', suppliers: [{ group: 'auto', models: [] }] } } });
    await expect(service.select(42, 'auto', 'speed_first')).rejects.toThrow('暂不支持');
    expect(post).not.toHaveBeenCalled();
  });

  it('requires upstream confirmation of the exact strategy, even when the group is unchanged', async () => {
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', routing_strategies: [{ strategy: 'speed_first', name: '速度优先', description: '优先低延迟' }], suppliers: [{ group: 'auto', models: [] }] } } });
    post.mockResolvedValueOnce({ data: { success: true, data: { selected_group: 'auto', selected_routing_strategy: 'price_first' } } });
    await expect(service.select(42, 'auto', 'speed_first')).rejects.toThrow('未确认');
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('rejects unknown upstream strategy metadata', async () => {
    get.mockResolvedValueOnce({ data: { success: true, data: { account_id: 123, workspace_id: 9, selected_group: 'auto', routing_strategies: [{ strategy: 'unrecognized', name: 'Unknown', description: '' }], suppliers: [] } } });
    await expect(service.list(42)).rejects.toThrow('路由策略数据无效');
    expect(repo.update).not.toHaveBeenCalled();
  });

});
