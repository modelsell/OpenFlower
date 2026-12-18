import { Test } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import { randomBytes } from 'crypto';
import * as jwt from 'jsonwebtoken';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { ModelsellCredentialService } from '../modelsell/modelsell-credential.service';
import { configureHttpApplication } from '@/config/http-application';

describe('authenticated multipart upload', () => {
  let app: NestExpressApplication;
  let base: string;
  let token: string;
  const previousSecret = process.env.JWT_SECRET;
  const uploadFile = jest.fn(async file => `https://storage.example/${file.originalname}`);
  beforeAll(async () => {
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1m' });
    const module = await Test.createTestingModule({
      controllers: [UploadController],
      providers: [
        JwtAuthGuard,
        { provide: UploadService, useValue: { uploadFile } },
        { provide: RedisCacheService, useValue: { checkTokenAuth: jest.fn() } },
        { provide: ModelsellCredentialService, useValue: { resolveEnabled: jest.fn() } },
      ],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureHttpApplication(app);
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });
  afterAll(async () => {
    await app?.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  it('requires Bearer authentication and keeps the normal upload response', async () => {
    const image = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'));
    const send = (authorization: string) => {
      const body = new FormData();
      body.append('file', new Blob([image], { type: 'image/png' }), 'image.png');
      return fetch(`${base}/api/upload/file`, { method: 'POST', headers: { Authorization: authorization }, body });
    };
    expect((await send(token)).status).toBe(401);
    expect(uploadFile).not.toHaveBeenCalled();
    const response = await send(`Bearer ${token}`);
    expect(response.status).toBe(200);
    expect((await response.json()).data).toBe('https://storage.example/image.png');
    expect(uploadFile).toHaveBeenCalledWith(expect.objectContaining({ originalname: 'image.png', size: image.byteLength }));
  });
});
