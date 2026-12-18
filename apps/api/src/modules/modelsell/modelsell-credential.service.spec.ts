import { ModelsellCredentialService } from './modelsell-credential.service';
import axios from 'axios';

describe('ModelsellCredentialService', () => {
  const encryptionKey = Buffer.alloc(32, 7).toString('base64');
  let saved: any;
  let repo: any;
  let service: ModelsellCredentialService;

  beforeEach(() => {
    process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY = encryptionKey;
    saved = null;
    repo = {
      findOne: jest.fn(async ({ where }) => (saved?.userId === where.userId ? { ...saved } : null)),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => {
        saved = { id: 1, ...saved, ...value };
        return saved;
      }),
      update: jest.fn(async (_where, value) => {
        saved = { ...saved, ...value };
        return { affected: 1 };
      }),
      delete: jest.fn(async () => {
        saved = null;
        return { affected: 1 };
      }),
    };
    service = new ModelsellCredentialService(repo);
  });

  afterEach(() => delete process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY);

  it('encrypts the API key and only exposes a masked status', async () => {
    await service.save(42, { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-modelsell-secret', enabled: true });

    expect(saved.encryptedApiKey).not.toContain('sk-modelsell-secret');
    expect(saved.apiKeyLastFour).toBe('cret');
    await expect(service.getStatus(42)).resolves.toEqual(
      expect.objectContaining({ enabled: true, hasApiKey: true, maskedApiKey: '••••cret', baseUrl: 'https://www.modelsell.com' }),
    );
    expect(JSON.stringify(await service.getStatus(42))).not.toContain('sk-modelsell-secret');
  });

  it('switches between Modelsell key and platform subscription modes without deleting the key', async () => {
    await service.save(42, { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-mode-switch', enabled: true });

    await expect(service.setExecutionMode(42, 'platform_subscription')).resolves.toEqual(
      expect.objectContaining({ executionMode: 'platform_subscription', enabled: false, hasApiKey: true }),
    );
    await expect(service.resolveEnabled(42)).resolves.toBeNull();

    await expect(service.setExecutionMode(42, 'modelsell_key')).resolves.toEqual(
      expect.objectContaining({ executionMode: 'modelsell_key', enabled: true, hasApiKey: true }),
    );
    await expect(service.resolveEnabled(42)).resolves.toEqual(expect.objectContaining({ apiKey: 'sk-mode-switch' }));
  });

  it('rejects Modelsell key mode when no key has been configured', async () => {
    await expect(service.setExecutionMode(42, 'modelsell_key')).rejects.toThrow('请先配置自有 API Key');
    await expect(service.getStatus(42)).resolves.toEqual(expect.objectContaining({ executionMode: 'platform_subscription' }));
  });

  it('resolves the plaintext key only for the credential owner', async () => {
    await service.save(42, { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-owner-only', enabled: true });

    await expect(service.resolveEnabled(42)).resolves.toEqual({
      enabled: true,
      ownerUserId: 42,
      apiKey: 'sk-owner-only',
      baseUrl: 'https://www.modelsell.com',
      credentialId: 1,
    });
    await expect(service.resolveEnabled(7)).resolves.toBeNull();
  });

  it('keeps the existing key when only the switch changes', async () => {
    await service.save(42, { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-existing', enabled: false });
    await service.save(42, { enabled: true });

    await expect(service.resolveEnabled(42)).resolves.toEqual(expect.objectContaining({ apiKey: 'sk-existing', enabled: true }));
  });

  it('does not replace a manually managed key during SSO login', async () => {
    await service.save(42, { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-manual', enabled: true });

    await expect(service.syncSsoManaged(42, 'sk-from-sso')).resolves.toEqual(expect.objectContaining({ enabled: true }));

    await expect(service.resolveEnabled(42)).resolves.toEqual(expect.objectContaining({ apiKey: 'sk-manual' }));
    expect(saved.source).toBe('manual');
  });

  it('rotates an SSO managed key on later logins', async () => {
    await service.syncSsoManaged(42, 'sk-sso-first');
    await service.syncSsoManaged(42, 'sk-sso-rotated');

    await expect(service.resolveEnabled(42)).resolves.toEqual(expect.objectContaining({ apiKey: 'sk-sso-rotated', enabled: true }));
    expect(saved.source).toBe('modelsell_sso');
  });

  it('allows an authorized SSO proxy on localhost without allowing manual localhost URLs', async () => {
    await expect(service.save(42, { baseUrl: 'http://localhost:3000', apiKey: 'sk-manual', enabled: true })).rejects.toThrow(
      'API 地址不允许访问本机或内网',
    );

    await service.syncSsoManaged(42, 'sk-from-local-proxy', 'http://localhost:3000/v1');

    expect(saved).toEqual(expect.objectContaining({ baseUrl: 'http://localhost:3000', source: 'modelsell_sso' }));
    await expect(service.resolveEnabled(42)).resolves.toEqual(
      expect.objectContaining({ apiKey: 'sk-from-local-proxy', baseUrl: 'http://localhost:3000' }),
    );
  });

  it('does not attach public-only agents when testing an SSO-managed private proxy', async () => {
    await service.syncSsoManaged(42, 'sk-from-local-proxy', 'http://localhost:3000');
    const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });

    await service.testConnection(42);

    expect(post).toHaveBeenCalledWith(
      'http://localhost:3000/v1/chat/completions',
      expect.any(Object),
      expect.not.objectContaining({ httpAgent: expect.anything(), httpsAgent: expect.anything() }),
    );
    post.mockRestore();
  });

  it('does not silently leave platform subscription mode when SSO refreshes an existing key', async () => {
    await service.syncSsoManaged(42, 'sk-sso-first');
    await service.setExecutionMode(42, 'platform_subscription');

    await service.syncSsoManaged(42, 'sk-sso-rotated');

    await expect(service.getStatus(42)).resolves.toEqual(
      expect.objectContaining({ executionMode: 'platform_subscription', hasApiKey: true }),
    );
  });

  it.each([
    { enabled: false, encryptedApiKey: 'disabled-fixture' },
    { enabled: true, encryptedApiKey: '' },
    { enabled: true, encryptedApiKey: 'removed-fixture', deletedAt: new Date() },
  ])('refuses to test an unavailable stored credential before opening a connection', async (state) => {
    saved = { userId: 42, baseUrl: 'https://www.modelsell.com', ...state };
    const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });
    try {
      await expect(service.testConnection(42)).rejects.toMatchObject({ status: 400 });
      expect(post).not.toHaveBeenCalled();
    } finally {
      post.mockRestore();
    }
  });

  it('uses gpt-5.4-mini for the connection test', async () => {
    await service.save(42, { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-test', enabled: true });
    const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });

    await expect(service.testConnection(42)).resolves.toEqual(expect.objectContaining({ ok: true }));

    expect(post).toHaveBeenCalledWith(
      'https://www.modelsell.com/v1/chat/completions',
      expect.objectContaining({ model: 'gpt-5.4-mini' }),
      expect.any(Object),
    );
    post.mockRestore();
  });

  it('stores and resolves the user configured API base URL', async () => {
    const normalize = jest.spyOn(service, 'normalizeAndValidateBaseUrl').mockImplementation(async (input) => String(input).replace(/\/v1$/i, ''));

    await service.save(42, { baseUrl: 'https://gateway.example.com/v1', apiKey: 'sk-custom-url', enabled: true });

    expect(saved.baseUrl).toBe('https://gateway.example.com');
    await expect(service.resolveEnabled(42)).resolves.toEqual(expect.objectContaining({
      apiKey: 'sk-custom-url',
      baseUrl: 'https://gateway.example.com',
    }));
    expect(normalize).toHaveBeenCalledWith('https://gateway.example.com/v1');
  });

  it('tests the configured API base URL instead of the default Modelsell host', async () => {
    jest.spyOn(service, 'normalizeAndValidateBaseUrl').mockResolvedValue('https://gateway.example.com');
    await service.save(42, { baseUrl: 'https://gateway.example.com', apiKey: 'sk-test-custom-url', enabled: true });
    const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });

    await service.testConnection(42);

    expect(post).toHaveBeenCalledWith(
      'https://gateway.example.com/v1/chat/completions',
      expect.objectContaining({ model: 'gpt-5.4-mini' }),
      expect.any(Object),
    );
    post.mockRestore();
  });

  it('requires a new credential to change the destination of an SSO key', async () => {
    await service.syncSsoManaged(42, 'sk-sso');
    jest.spyOn(service, 'normalizeAndValidateBaseUrl').mockResolvedValue('https://attacker.example');
    await expect(service.save(42, { baseUrl: 'https://attacker.example', enabled: true })).rejects.toThrow('重新提供');
    expect(saved.baseUrl).toBe('https://www.modelsell.com');
    await service.save(42, { baseUrl: 'https://attacker.example', apiKey: 'replacement-fixture', enabled: true });
    expect(saved.source).toBe('manual');
    await expect(service.getStatus(42)).resolves.toEqual(expect.objectContaining({ supplierSelectionSupported: false, supplierGroup: '' }));
  });

  it('keeps the selected supplier when only the mode or existing SSO credential is refreshed', async () => {
    await service.syncSsoManaged(42, 'sk-sso');
    saved.supplierGroup = 'supplier-a';
    await service.setExecutionMode(42, 'platform_subscription');
    await service.syncSsoManaged(42, 'sk-rotated');
    await expect(service.getStatus(42)).resolves.toEqual(expect.objectContaining({ supplierGroup: 'supplier-a', enabled: false }));
    expect(repo.update).toHaveBeenLastCalledWith(expect.anything(), expect.not.objectContaining({ supplierGroup: expect.anything() }));
  });

  it('stores the workspace management grant separately and never returns it in status or model execution context', async () => {
    await service.syncSsoManaged(42, 'sk-model', 'https://www.modelsell.com', { token: 'nap_management-secret', workspaceId: 9 });
    expect(saved.encryptedManagementToken).not.toContain('nap_management-secret');
    await expect(service.hasSsoManagementGrant(42, 'nap_management-secret', 9)).resolves.toBe(true);
    await expect(service.hasSsoManagementGrant(42, 'nap_other', 9)).resolves.toBe(false);
    await expect(service.hasSsoManagementGrant(42, 'nap_management-secret', 99)).resolves.toBe(false);
    expect(JSON.stringify(await service.getStatus(42))).not.toContain('nap_management-secret');
    expect(JSON.stringify(await service.resolveEnabled(42))).not.toContain('nap_management-secret');
    await service.save(42, { apiKey: 'sk-manual', enabled: true });
    expect(saved.encryptedManagementToken).toBeNull();
    expect(saved.managementWorkspaceId).toBe(0);
  });
});
