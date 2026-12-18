import { promises as dns } from 'dns';
import axios from 'axios';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { UploadService } from './upload.service';

jest.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: jest.fn() }));

describe('UploadService Cloudflare R2 storage', () => {
  const configs = {
    storageStatus: '1',
    storageType: 'r2',
    r2Status: '1',
    r2AccountId: '0'.repeat(32),
    r2AccessKeyId: 'access-key-id',
    r2SecretAccessKey: 'secret-access-key',
    r2Bucket: 'openflower-assets',
    r2PublicDomain: 'https://assets.example.com/',
  };

  let service: UploadService;
  let sendSpy: jest.SpyInstance;

  beforeEach(() => {
    const globalConfigService = {
      getConfigs: jest.fn(async (keys: string[]) => {
        if (keys.length === 1) return configs[keys[0]];
        return keys.reduce((result, key) => {
          result[key] = configs[key];
          return result;
        }, {});
      }),
    };
    service = new UploadService(globalConfigService as any);
    sendSpy = jest.spyOn(S3Client.prototype, 'send').mockResolvedValue({} as never);
    jest.spyOn(S3Client.prototype, 'destroy').mockImplementation(() => undefined);
    (getSignedUrl as jest.Mock).mockResolvedValue('https://account-id.r2.cloudflarestorage.com/signed-put');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('uploads a file buffer and returns its configured public URL', async () => {
    const result = await service.uploadFile({
      originalname: 'example image.png',
      filename: 'example image.png',
      buffer: Buffer.from('image'),
      mimetype: 'image/png',
      dir: 'canvas',
    });

    expect(result).toMatch(/^https:\/\/assets\.example\.com\/canvas\/example%20image[a-z0-9]+\.png$/);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    const command = sendSpy.mock.calls[0][0] as PutObjectCommand;
    expect(command.input).toMatchObject({
      Bucket: 'openflower-assets',
      ContentType: 'image/png',
    });
    expect(command.input.Key).toMatch(/^canvas\/example image[a-z0-9]+\.png$/);
    expect(command.input).not.toHaveProperty('ACL');
  });

  test('downloads a URL and stores the response in R2', async () => {
    jest.spyOn(dns, 'lookup').mockResolvedValue([{ address: '8.8.8.8', family: 4 }] as never);
    jest.spyOn(axios, 'get').mockResolvedValue({
      data: Buffer.from('video'),
      headers: { 'content-type': 'video/mp4' },
    } as any);

    const result = await service.uploadFile('https://upstream.example.com/output.mp4', 'video');

    expect(result).toMatch(/^https:\/\/assets\.example\.com\/video\/.+\.mp4$/);
    const command = sendSpy.mock.calls[0][0] as PutObjectCommand;
    expect(command.input).toMatchObject({
      Bucket: 'openflower-assets',
      ContentType: 'video/mp4',
      Body: Buffer.from('video'),
    });
  });

  test('routes a buffer through the currently configured storage provider', async () => {
    const result = await service.uploadBufferByConfiguredStorage({
      filename: 'generated.png',
      buffer: Buffer.from('image'),
      dir: 'aigc',
      contentType: 'image/png',
    });

    expect(result).toEqual({
      storageType: 'r2',
      url: 'https://assets.example.com/aigc/generated.png',
    });
    const command = sendSpy.mock.calls[0][0] as PutObjectCommand;
    expect(command.input).toMatchObject({
      Bucket: 'openflower-assets',
      Key: 'aigc/generated.png',
      ContentType: 'image/png',
    });
  });

  test('falls back to the bounded multipart path when an older client omits size', async () => {
    await expect(service.getDirectUploadSession({ filename: 'photo.png' })).resolves.toEqual({ mode: 'proxy', storageType: 'r2' });
    expect(getSignedUrl).not.toHaveBeenCalled();
  });

  test('creates a short-lived direct upload session without exposing R2 credentials', async () => {
    const session = await service.getDirectUploadSession({
      filename: 'example image.png',
      contentType: 'image/png',
      size: 1024,
      dir: '../canvas/project 1',
      expireSeconds: 300,
    });

    expect(session).toMatchObject({
      mode: 'direct',
      storageType: 'r2',
      method: 'PUT',
      uploadUrl: 'https://account-id.r2.cloudflarestorage.com/signed-put',
      headers: { 'Content-Type': 'image/png' },
      expiresIn: 300,
    });
    expect(session.publicUrl).toMatch(/^https:\/\/assets\.example\.com\/canvas\/project1\/.+\.png$/);
    const [, command, options] = (getSignedUrl as jest.Mock).mock.calls[0];
    expect(command.input).toMatchObject({ ContentLength: 1024, ContentType: 'image/png' });
    expect(options.signableHeaders).toEqual(new Set(['content-type', 'content-length']));
    expect(JSON.stringify(session)).not.toContain('access-key-id');
    expect(JSON.stringify(session)).not.toContain('secret-access-key');
  });
});
