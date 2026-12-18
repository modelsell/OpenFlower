type ModelsellOverrideCredential = { apiKey: string; baseUrl: string };

const MODEL_URL_KEYS = new Set([
  'openaiBaseUrl', 'sunoProxyUrl', 'docmee_url', 'replicate_url', 'tripo3dUrl', 'mjApiUrl', 'mjBatchApiUrl',
  'lumaUrl', 'lumaBigModelUrl', 'lumaRunwayModelUrl', 'lumaPikaModelUrl', 'kelingUrl', 'viduUrl', 'pixverseUrl',
  'minimaxUrl', 'sora2Url', 'veoUrl', 'seedanceUrl', 'wanUrl', 'grokUrl', 'imgFluxUrl', 'imgGptImageUrl', 'imgGptImage2Url',
  'imgNanoBananaUrl', 'imgNanoBananaProUrl', 'imgQwenImageUrl', 'imgSeedreamUrl', 'imgWanxWatermarkUrl',
  'imgMultiAngleUrl', 'aliPosterApiEndpoint', 'imgFocusSegmentApiUrl', 'pptRquestUrl',
]);

const MODEL_KEY_KEYS = new Set([
  'sunoProxyKey', 'docmee_token', 'replicate_token', 'tripo3dToken', 'mjApiKey', 'mjBatchApiKey',
  'lumaToken', 'lumaBigModelToken', 'lumaRunwayModelToken', 'lumaPikaModelToken', 'kelingToken', 'viduToken',
  'pixverseToken', 'minimaxToken', 'sora2Token', 'veoToken', 'seedanceToken', 'wanToken', 'grokToken', 'imgFluxToken',
  'imgGptImageToken', 'imgGptImage2Token', 'imgNanoBananaToken', 'imgNanoBananaProToken', 'imgQwenImageToken',
  'imgSeedreamToken', 'imgWanxWatermarkApiKey', 'imgMultiAngleApiKey', 'aliPosterApiKey', 'imgFocusSegmentApiKey',
  'baiduFanyiAppId', 'baiduFanyiSecret', 'pptAccessToken', 'pptAccessSecret', 'pptAuthorizationToken', 'gptsKey',
]);

export function overrideModelsellConfig(key: string, platformValue: any, credential?: ModelsellOverrideCredential | null) {
  if (!credential) return platformValue;
  if (MODEL_URL_KEYS.has(key) || /MjProxyUrl$/.test(key)) return credential.baseUrl;
  if (MODEL_KEY_KEYS.has(key) || /MjProxyKey$/.test(key)) return credential.apiKey;
  return platformValue;
}

export function isModelsellManagedConfigKey(key: string): boolean {
  return MODEL_URL_KEYS.has(key) || MODEL_KEY_KEYS.has(key) || /MjProxy(?:Url|Key)$/.test(key);
}
