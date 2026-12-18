import { overrideModelsellConfig } from './modelsell-config';

describe('overrideModelsellConfig', () => {
  const credential = { apiKey: 'sk-user', baseUrl: 'https://www.modelsell.com' };

  it('overrides system-managed model URLs and keys', () => {
    expect(overrideModelsellConfig('seedanceUrl', 'https://platform.example', credential)).toBe('https://www.modelsell.com');
    expect(overrideModelsellConfig('seedanceToken', 'platform-key', credential)).toBe('sk-user');
    expect(overrideModelsellConfig('grokUrl', 'https://platform.example', credential)).toBe('https://www.modelsell.com');
    expect(overrideModelsellConfig('grokToken', 'platform-key', credential)).toBe('sk-user');
    expect(overrideModelsellConfig('sunoProxyKey', 'platform-key', credential)).toBe('sk-user');
    expect(overrideModelsellConfig('docmee_url', 'https://ppt.example', credential)).toBe('https://www.modelsell.com');
    expect(overrideModelsellConfig('baiduFanyiSecret', 'platform-secret', credential)).toBe('sk-user');
  });

  it('does not override infrastructure or user-authored agent credentials', () => {
    expect(overrideModelsellConfig('aliOssAccessKeySecret', 'oss-secret', credential)).toBe('oss-secret');
    expect(overrideModelsellConfig('payStripeSecretKey', 'stripe-secret', credential)).toBe('stripe-secret');
    expect(overrideModelsellConfig('wechatOfficialAppSecret', 'wechat-secret', credential)).toBe('wechat-secret');
    expect(overrideModelsellConfig('cozeApiToken', 'coze-token', credential)).toBe('coze-token');
  });
});
