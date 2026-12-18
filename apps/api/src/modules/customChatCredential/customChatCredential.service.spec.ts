import { promises as dns } from 'dns';
import axios from 'axios';
import { encryptModelsellApiKey } from '../modelsell/modelsell-crypto';
import { HttpException } from '@nestjs/common';
import { CustomChatCredentialService } from './customChatCredential.service';

describe('CustomChatCredentialService', () => {
  const repo = {
    findOne: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => ({ id: 1, ...value })),
    delete: jest.fn(),
  };
  const service = new CustomChatCredentialService(repo as any);

  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.restoreAllMocks());

  it.each([
    { enabled: false, encryptedApiKey: 'disabled-fixture' },
    { enabled: true, encryptedApiKey: '' },
    { enabled: true, encryptedApiKey: 'removed-fixture', deletedAt: new Date() },
  ])('does not test disabled or removed stored credentials', async (state) => {
    repo.findOne.mockResolvedValue({ baseUrl: 'https://api.openai.com/v1', ...state });
    const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });
    await expect(service.testConnection(42, 'model')).rejects.toMatchObject({ status: 400 });
    expect(post).not.toHaveBeenCalled();
  });

  it('tests an enabled credential on its configured approved upstream', async () => {
    const previous = process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY;
    process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString('base64');
    try {
      repo.findOne.mockResolvedValue({ enabled: true, baseUrl: 'https://api.openai.com/v1', encryptedApiKey: encryptModelsellApiKey('test-only-key') });
      jest.spyOn(service, 'normalizeAndValidateBaseUrl').mockResolvedValue('https://api.openai.com/v1');
      const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: {} });
      await expect(service.testConnection(42, 'model')).resolves.toMatchObject({ ok: true });
      expect(post).toHaveBeenCalledWith('https://api.openai.com/v1/chat/completions', expect.any(Object), expect.objectContaining({ maxRedirects: 0 }));
    } finally {
      if (previous === undefined) delete process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY;
      else process.env.MODELSELL_CREDENTIAL_ENCRYPTION_KEY = previous;
    }
  });

  it('rejects localhost and private API targets', async () => {
    await expect(service.normalizeAndValidateBaseUrl('http://127.0.0.1:3000')).rejects.toBeInstanceOf(HttpException);
    await expect(service.normalizeAndValidateBaseUrl('http://localhost:3000')).rejects.toBeInstanceOf(HttpException);
  });

  it('normalizes a public HTTPS API target', async () => {
    jest.spyOn(dns, 'lookup').mockResolvedValue([{ address: '93.184.215.14', family: 4 }] as any);
    await expect(service.normalizeAndValidateBaseUrl('https://api.openai.com/v1/')).resolves.toBe('https://api.openai.com/v1');
  });
});
