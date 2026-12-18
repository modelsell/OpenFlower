import { baseRequest } from '@/common/utils/baseRequest';
import { GoneException } from '@nestjs/common';
import { GlobalConfigController } from './globalConfig.controller';
import { GlobalConfigService } from './globalConfig.service';

jest.mock('@/common/utils/baseRequest', () => ({ baseRequest: jest.fn() }));

function makeRepository() {
  return {
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
}

describe('GlobalConfigService queryFrontConfig cache behavior', () => {
  let configRepository: ReturnType<typeof makeRepository>;
  let noticeRepository: ReturnType<typeof makeRepository>;
  let service: GlobalConfigService;

  beforeEach(() => {
    jest.clearAllMocks();
    configRepository = makeRepository();
    noticeRepository = makeRepository();
    service = new GlobalConfigService(configRepository as any, {} as any, noticeRepository as any, {} as any, { current: jest.fn() } as any);
    (service as any).globalConfigs = {
      siteName: 'Rocket Test',
      clientHomePath: '/canvas',
      wechatOfficialAppId: 'wx-app',
      wechatOfficialAppSecret: 'wx-secret',
      domain: 'https://old.example.com',
      privateOnlyKey: 'hidden',
    };
    (service as any).publicNoticeConfigs = {
      privacyAgreement: 'privacy cached',
      userAgreement: 'user cached',
      privacyAgreement_en: 'privacy en cached',
      userAgreement_en: 'user en cached',
    };
  });

  test('returns public config from memory without querying config repository', async () => {
    const result: any = await service.queryFrontConfig({ domain: 'https://new.example.com' }, {} as any);

    expect(result.siteName).toBe('Rocket Test');
    expect(result.clientHomePath).toBe('/canvas');
    expect(result.privateOnlyKey).toBeUndefined();
    expect(result.isUseWxLogin).toBe(false);
    expect(configRepository.find).not.toHaveBeenCalled();
  });

  test('does not expose provider secrets in frontend config response', async () => {
    const providerSecretKeys = [
      'veoToken',
      'viduToken',
      'seedanceToken',
      'wanToken',
      'minimaxToken',
      'imgNanoBananaToken',
      'imgNanoBananaProToken',
      'imgGptImageToken',
      'imgGptImage2Token',
      'imgQwenImageToken',
      'imgSeedreamToken',
      'aliPosterApiKey',
      'rocketAiKey',
    ];
    providerSecretKeys.forEach((key) => {
      (service as any).globalConfigs[key] = `${key}-secret`;
    });

    const result: any = await service.queryFrontConfig({}, {} as any);

    providerSecretKeys.forEach((key) => {
      expect(result[key]).toBeUndefined();
    });
  });

  test('ignores stored WeChat identity settings while retaining merchant payment and other login settings', async () => {
    const retired = {
      isUseWxLogin: '1',
      wechatRegisterStatus: '1',
      wechatSilentLoginStatus: '1',
      wechatOfficialAppId: 'old-id',
      wechatOfficialAppSecret: 'old-secret',
      wechatJsapiTicket: 'old-ticket',
      officialNotApproveQrCode: 'old-qr',
    };
    const retained = { payWechatStatus: '1', payWeChatAppId: 'merchant-app', emailLoginStatus: '1' };
    const rows = Object.entries({ ...retired, ...retained }).map(([configKey, configVal]) => ({ configKey, configVal }));
    configRepository.find.mockResolvedValue([...rows, { configKey: null, configVal: null }]);
    noticeRepository.find.mockResolvedValue([]);
    jest.spyOn(service, 'initBaiduSensitive').mockResolvedValue(undefined);

    await service.onModuleInit();

    const disabled = { isUseWxLogin: false, wechatRegisterStatus: '0', wechatSilentLoginStatus: '0' };
    const internal = await service.getConfigs(Object.keys({ ...retired, ...retained }));
    expect(internal).toMatchObject({ ...disabled, ...retained });
    expect(internal.wechatOfficialAppSecret).toBeUndefined();
    expect(internal.wechatJsapiTicket).toBeUndefined();
    const publicConfig = await service.queryFrontConfig({}, {});
    expect(publicConfig).toMatchObject({ ...disabled, payWechatStatus: '1', emailLoginStatus: '1' });
    expect(publicConfig).not.toHaveProperty('officialNotApproveQrCode');
    expect(publicConfig).not.toHaveProperty('wechatOfficialAppId');
    const keys = Object.keys({ ...retired, ...retained });
    const admin = await service.queryConfig({ keys }, { user: { role: 'super' } } as any);
    expect(admin).toEqual(retained);
  });

  test.each([
    'isUseWxLogin', ' WECHATRegisterStatus ', 'wechatSilentLoginStatus',
    'wechatOfficialAppId', 'wechatOfficialAppSecret', 'wechatOfficialToken', 'wechatOfficialName',
    'wechatMiniAppSecret', 'wechatAccessToken', 'wechatJsapiTicket', 'officialApproveStatus',
    'officialNotApproveQrCode', 'officialSubscribeText', 'officialBindAccountText',
    'officialScanLoginText', 'officialAutoReplyText',
  ])('rejects retired %s through generic writes before any rows change', async configKey => {
    const setting = { configKey, configVal: 'unused' };
    const settings = [{ configKey: 'siteName', configVal: 'unchanged' }, setting];
    await expect(service.createOrUpdate(setting)).rejects.toMatchObject({ status: 410 });
    await expect(service.setConfig({ settings })).rejects.toMatchObject({ status: 410 });
    await expect(service.setNoticeConfig({ settings })).rejects.toMatchObject({ status: 410 });
    expect(configRepository.findOne).not.toHaveBeenCalled();
    expect(noticeRepository.findOne).not.toHaveBeenCalled();
  });

  test('allows merchant credentials to be updated independently', async () => {
    await service.createOrUpdate({ configKey: 'payWeChatSecret', configVal: 'fixture-merchant-secret' });
    expect(configRepository.save).toHaveBeenCalledWith({
      configKey: 'payWeChatSecret', configVal: 'fixture-merchant-secret', status: 1,
    });
  });

  test('retires legacy activation without sending or persisting the supplied value', async () => {
    const controller = new GlobalConfigController(service);
    expect(() => controller.setKey()).toThrow(GoneException);
    await expect(service.createOrUpdate({ configKey: 'rocketAiKey', configVal: 'fixture-activation' }))
      .rejects.toMatchObject({ status: 410 });
    await expect(service.setConfig({ settings: [
      { configKey: 'siteName', configVal: 'fixture-site' },
      { configKey: 'ROCKETAiKey', configVal: 'fixture-activation' },
    ] })).rejects.toMatchObject({ status: 410 });
    expect(baseRequest).not.toHaveBeenCalled();
    expect(configRepository.findOne).not.toHaveBeenCalled();
    expect(configRepository.save).not.toHaveBeenCalled();
    expect(configRepository.update).not.toHaveBeenCalled();
  });

  test('bulk configuration never returns the private configuration cache', async () => {
    const result = await service.queryAllConfig({ user: { role: 'super' } } as any);
    expect(result).toHaveProperty('siteName', 'Rocket Test');
    expect(result).not.toHaveProperty('privateOnlyKey');
    expect(result).not.toHaveProperty('wechatOfficialAppSecret');
  });

  test('masks targeted secret reads even for a super administrator', async () => {
    configRepository.find.mockResolvedValue([
      { configKey: 'smtpPassword', configVal: 'fixture-password' },
      { configKey: 'upstreamBaseUrl', configVal: 'https://example.com' },
    ]);
    const result = await service.queryConfig({ keys: ['smtpPassword', 'upstreamBaseUrl'] }, { user: { role: 'super' } } as any);
    expect(result.smtpPassword).toBe('••••••••');
    expect(result.upstreamBaseUrl).toBe('https://example.com');
  });

  test('masks R2 configuration for non-super administrators', async () => {
    configRepository.find.mockResolvedValue([
      { configKey: 'r2AccessKeyId', configVal: 'access-key-id-value' },
      { configKey: 'r2SecretAccessKey', configVal: 'secret-access-key-value' },
      { configKey: 'r2Status', configVal: '1' },
    ]);

    const result: any = await service.queryConfig(
      { keys: ['r2AccessKeyId', 'r2SecretAccessKey', 'r2Status'] },
      { user: { role: 'admin' } } as any,
    );

    expect(result.r2AccessKeyId).not.toBe('access-key-id-value');
    expect(result.r2SecretAccessKey).not.toBe('secret-access-key-value');
    expect(result.r2Status).toBe('1');
  });

  test('exposes WaveSpeed image price metadata without provider credentials', async () => {
    const priceKeys = [
      'imgNanoBanana2Price',
      'imgNanoBanana21Price',
      'imgNanoBanana2LitePrice',
      'imgSeedream50LitePrice',
      'imgSeedream50FlashPrice',
      'imgSeedream50ProPrice',
      'imgGptImage2Price',
      'imgWan27Price',
      'imgWan26Price',
      'imgWan25Price',
      'imgFlux2KleinPrice',
      'imgZImageTurboPrice',
    ];
    priceKeys.forEach((key, index) => ((service as any).globalConfigs[key] = String(index + 1)));

    const result: any = await service.queryFrontConfig({}, {} as any);

    priceKeys.forEach((key, index) => expect(result[key]).toBe(String(index + 1)));
  });

  test('does not write domain or refresh all config during frontend config query', async () => {
    const createOrUpdateSpy = jest.spyOn(service, 'createOrUpdate');
    const initGetAllConfigSpy = jest.spyOn(service, 'initGetAllConfig');

    await service.queryFrontConfig({ domain: 'https://new.example.com' }, {} as any);

    expect(createOrUpdateSpy).not.toHaveBeenCalled();
    expect(initGetAllConfigSpy).not.toHaveBeenCalled();
  });

  test('returns notice values from public notice cache without querying notice repository', async () => {
    const result: any = await service.queryFrontConfig({}, {} as any);

    expect(result.privacyAgreement).toBe('privacy cached');
    expect(result.userAgreement).toBe('user cached');
    expect(result.privacyAgreement_en).toBe('privacy en cached');
    expect(result.userAgreement_en).toBe('user en cached');
    expect(noticeRepository.findOne).not.toHaveBeenCalled();
  });

  test('setNoticeConfig refreshes public notice cache after updates', async () => {
    noticeRepository.findOne.mockResolvedValue(null);
    noticeRepository.save.mockResolvedValue({});
    noticeRepository.find.mockResolvedValue([
      { configKey: 'privacyAgreement', configVal: 'privacy fresh' },
      { configKey: 'userAgreement', configVal: 'user fresh' },
      { configKey: 'privacyAgreement_en', configVal: 'privacy en fresh' },
      { configKey: 'userAgreement_en', configVal: 'user en fresh' },
    ]);

    await service.setNoticeConfig({
      settings: [{ configKey: 'privacyAgreement', configVal: 'privacy fresh' }],
    } as any);

    expect(noticeRepository.find).toHaveBeenCalled();
    expect((service as any).publicNoticeConfigs).toEqual({
      privacyAgreement: 'privacy fresh',
      userAgreement: 'user fresh',
      privacyAgreement_en: 'privacy en fresh',
      userAgreement_en: 'user en fresh',
    });
  });

  test('initializes missing email login and registration flags as disabled', async () => {
    configRepository.find.mockResolvedValue([]);
    configRepository.findOne.mockResolvedValue(null);
    configRepository.save.mockImplementation(async (setting) => setting);
    noticeRepository.find.mockResolvedValue([]);
    jest.spyOn(service, 'initBaiduSensitive').mockResolvedValue(undefined);

    await service.initGetAllConfig();

    expect(configRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ configKey: 'emailLoginStatus', configVal: '0' }),
    );
    expect(configRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ configKey: 'emailRegisterStatus', configVal: '0' }),
    );
  });

  test('updates one config row and removes duplicate rows for the same key', async () => {
    configRepository.findOne.mockResolvedValue({ id: 7, configKey: 'emailRegisterStatus', configVal: '0' });
    configRepository.update.mockResolvedValue({ affected: 1 });
    configRepository.delete.mockResolvedValue({ affected: 2 });

    await service.createOrUpdate({ configKey: 'emailRegisterStatus', configVal: '1', status: 1 });

    expect(configRepository.update).toHaveBeenCalledWith(7, { configVal: '1', status: 1 });
    expect(configRepository.delete).toHaveBeenCalledWith({
      configKey: 'emailRegisterStatus',
      id: expect.anything(),
    });
  });
});
