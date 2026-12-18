import { Logger } from '@nestjs/common';
import { Jimp, JimpMime } from 'jimp';
import { downloadPublicImage } from '@/common/utils/publicHttpTarget';
import * as fs from 'fs';
import * as path from 'path';
import { tmpdir } from 'os';
import { UploadService } from '@/modules/upload/upload.service';
import WishUtils from '@/common/utils/wishUtils';
import { PicWishService } from './pic-wish.service';
import { buildImageEditRequest, executeImageEditRequest, extractImageResult } from '@/common/utils/imageEditRequest';

jest.mock('@/common/utils/publicHttpTarget', () => ({
  downloadPublicImage: jest.fn().mockResolvedValue(Buffer.from('image')),
}));
jest.mock('@/common/utils/imageEditRequest', () => ({
  buildImageEditRequest: jest.fn(),
  executeImageEditRequest: jest.fn(),
  extractImageResult: jest.fn(),
}));

const decodePng = Jimp.read.bind(Jimp);

describe('Seedream inpaint request', () => {
  let service: PicWishService;
  let uploadFile: jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(Logger, 'log').mockImplementation(() => {});
    jest.spyOn(Logger, 'debug').mockImplementation(() => {});
    const marked = {
      bitmap: { width: 2000, height: 1000 },
      setPixelColor: jest.fn(),
      getBuffer: jest.fn().mockResolvedValue(Buffer.from('marked')),
    };
    const original = { bitmap: marked.bitmap, clone: () => marked };
    jest.spyOn(Jimp, 'read').mockResolvedValueOnce(original as any);
    const outputPng = await new Jimp({ width: 100, height: 100, color: 0x00000000 }).getBuffer(JimpMime.png);
    jest.mocked(downloadPublicImage).mockResolvedValue(outputPng);
    jest.mocked(buildImageEditRequest).mockResolvedValue({
      url: 'https://provider.test/images', headers: {}, body: {},
      meta: { isQwenImage2: false, isGptImage2: false, isGptImage1: false, isNanoBanana: false, isNanoBananaPro: false, isSeedream: true, isFlux: false },
    });
    jest.mocked(executeImageEditRequest).mockResolvedValue({ id: 'upstream-result' });
    jest.mocked(extractImageResult).mockResolvedValue({ url: 'https://provider.test/result.png' });
    uploadFile = jest.fn()
      .mockResolvedValueOnce({ storageType: 'local', url: 'https://assets.test/marked.png' })
      .mockResolvedValueOnce({ storageType: 'local', url: 'https://assets.test/final.png' });
    service = Object.create(PicWishService.prototype);
    Object.assign(service, {
      globalConfigService: {},
      uploadService: { uploadBufferByConfiguredStorage: uploadFile, uploadFileByAliOss: jest.fn().mockRejectedValue(new Error('require accessKeyId, accessKeySecret')) },
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it.each(['dola-seedream-5-0-flash-260915', 'dola-seedream-5-0-pro-260628'])
  ('sends normalized original-image bbox coordinates for %s', async modelName => {
    const result = await service.inpaintWithRedBox(
      'https://assets.test/original.png',
      { x: 50, y: 25, w: 200, h: 125 },
      'replace the object with a vase',
      500,
      250,
      modelName,
      '2:1',
      '2K',
    );
    const request = jest.mocked(buildImageEditRequest).mock.calls[0][1];
    // The thumbnail selection scales to {x:200,y:100,w:800,h:500} on the 2000×1000 original.
    expect(request.prompt).toContain('Image 1 <bbox>100 100 500 600</bbox>');
    expect(request.prompt).toContain('Completely remove the red rectangle');
    expect(request.images).toEqual(['https://assets.test/marked.png']);
    expect(request.modelName).toBe(modelName);
    expect(result.imageURL).toBe('https://assets.test/final.png');
    expect(uploadFile).toHaveBeenCalledTimes(2);
  });

  it.each(['gpt-image-2.6-sunburst', 'gpt-image-2.6-flare'])('uses a separate transparent PNG markup layer for %s', async modelName => {
    const original = new Jimp({ width: 100, height: 100, color: 0xffffffff });
    jest.mocked(Jimp.read).mockReset().mockResolvedValueOnce(original as any);
    await service.inpaintWithRedBox(
      'https://assets.test/original.webp', { x: 10, y: 10, w: 30, h: 30 }, 'replace the marked chair', 100, 100,
      modelName, undefined, 'auto', { quality: 'xhigh', complexity: 'low', outputFormat: 'webp', outputCompression: 0, moderation: 'low' },
    );
    const request = jest.mocked(buildImageEditRequest).mock.calls[0][1];
    expect(request).toMatchObject({
      images: ['https://assets.test/original.webp'], markup: { image_url: 'https://assets.test/marked.png' },
      quality: 'xhigh', complexity: 'low', outputFormat: 'webp', outputCompression: 0, moderation: 'low',
    });
    expect(request).not.toHaveProperty('mask');
    const markup = await decodePng(uploadFile.mock.calls[0][0].buffer);
    expect(markup.bitmap.width).toBe(100);
    expect(markup.bitmap.height).toBe(100);
    expect(markup.getPixelColor(0, 0) & 0xff).toBe(0);
    expect(markup.getPixelColor(10, 10) & 0xff).toBe(255);
    expect(original.getPixelColor(10, 10)).toBe(0xffffffff);
  });

  it.each(['gif', 'svg'])('rejects %s in the single-result rectangle editor before uploading', async outputFormat => {
    await expect(service.inpaintWithRedBox(
      'https://assets.test/original.png', { x: 10, y: 10, w: 30, h: 30 }, 'edit', 100, 100,
      'gpt-image-2.6-flare', undefined, 'auto', { outputFormat },
    )).rejects.toThrow('局部重绘仅支持');
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it('keeps the existing annotation prompt for other image models', async () => {
    await service.inpaintWithRedBox(
      'https://assets.test/original.png',
      { x: 100, y: 50, w: 200, h: 100 },
      'replace the object',
      2000,
      1000,
      'gemini-nano-banana-2.1',
    );
    const request = jest.mocked(buildImageEditRequest).mock.calls[0][1];
    expect(request.prompt).toContain('inside the red rectangle annotation');
    expect(request.prompt).not.toContain('<bbox>');
  });

  it('forwards transparent background, Pro optimization and explicit false watermark while retaining PNG alpha', async () => {
    const original = new Jimp({ width: 100, height: 100, color: 0x00000000 });
    const output = new Jimp({ width: 100, height: 100, color: 0x00000000 });
    jest.mocked(Jimp.read).mockReset().mockResolvedValueOnce(original as any);
    const outputPng = await output.getBuffer(JimpMime.png);
    jest.mocked(downloadPublicImage).mockResolvedValue(outputPng);
    await service.inpaintWithRedBox(
      'https://assets.test/original.png', { x: 10, y: 10, w: 20, h: 20 }, 'a glass vase', 100, 100,
      'dola-seedream-5-0-pro-260628', '1:1', '1K', { background: 'transparent', optimizePromptMode: 'fast', watermark: false },
    );
    expect(jest.mocked(buildImageEditRequest).mock.calls[0][1]).toMatchObject({
      background: 'transparent', optimizePromptMode: 'fast', watermark: false, outputFormat: 'png',
    });
    const markedPng = await decodePng(uploadFile.mock.calls[0][0].buffer);
    const finalPng = await decodePng(uploadFile.mock.calls[1][0].buffer);
    expect(markedPng.getPixelColor(0, 0) & 0xff).toBe(0);
    expect(finalPng.getPixelColor(0, 0) & 0xff).toBe(0);
    expect(uploadFile.mock.calls[0][0]).toMatchObject({ contentType: 'image/png' });
    expect(uploadFile.mock.calls[1][0]).toMatchObject({ buffer: outputPng, contentType: 'image/png' });
    expect((service as any).uploadService.uploadFileByAliOss).not.toHaveBeenCalled();
  });

  it('saves both transparent PNG inputs and results using local storage when OSS keys are absent', async () => {
    const directory = fs.mkdtempSync(path.join(tmpdir(), 'openflower-inpaint-'));
    const configs = { storageStatus: '1', storageType: 'local', localhostLink: 'https://assets.test' };
    const globalConfig = { getConfigs: jest.fn(async (keys: string[]) => keys.length === 1 ? configs[keys[0]] : Object.fromEntries(keys.map(key => [key, configs[key]]))) };
    const localUpload = new UploadService(globalConfig as any);
    const upload = jest.spyOn(localUpload, 'uploadBufferByConfiguredStorage');
    const ossUpload = jest.spyOn(localUpload, 'uploadFileByAliOss').mockRejectedValue(new Error('require accessKeyId, accessKeySecret'));
    jest.spyOn(WishUtils, 'getLocalStoragePath').mockReturnValue(directory);
    (service as any).uploadService = localUpload;
    const original = new Jimp({ width: 100, height: 100, color: 0x00000000 });
    const outputPng = await new Jimp({ width: 100, height: 100, color: 0x00000000 }).getBuffer(JimpMime.png);
    jest.mocked(Jimp.read).mockReset().mockResolvedValueOnce(original as any);
    jest.mocked(downloadPublicImage).mockResolvedValue(outputPng);
    try {
      const result = await service.inpaintWithRedBox(
        'https://assets.test/original.png', { x: 10, y: 10, w: 20, h: 20 }, 'a glass vase', 100, 100,
        'dola-seedream-5-0-pro-260628', '1:1', '1K', { background: 'transparent', optimizePromptMode: 'fast', watermark: false },
      );
      expect(result.markedImageUrl).toMatch(/^https:\/\/assets\.test\/service_file\/inpaint_marked_.+\.png$/);
      expect(result.imageURL).toMatch(/^https:\/\/assets\.test\/service_file\/inpaint_.+\.png$/);
      const markedBuffer = fs.readFileSync(path.join(directory, decodeURIComponent(new URL(result.markedImageUrl).pathname.split('/').pop()!)));
      const finalBuffer = fs.readFileSync(path.join(directory, decodeURIComponent(new URL(result.imageURL).pathname.split('/').pop()!)));
      expect(finalBuffer).toEqual(outputPng);
      expect((await decodePng(markedBuffer)).getPixelColor(0, 0) & 0xff).toBe(0);
      expect((await decodePng(finalBuffer)).getPixelColor(0, 0) & 0xff).toBe(0);
      expect(upload).toHaveBeenCalledTimes(2);
      expect(upload.mock.calls.every(([options]) => options.contentType === 'image/png')).toBe(true);
      expect(jest.mocked(buildImageEditRequest).mock.calls[0][1]).toMatchObject({ images: [result.markedImageUrl], background: 'transparent', watermark: false });
      expect(ossUpload).not.toHaveBeenCalled();
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it('preserves upstream JPEG bytes and labels the stored result with its actual format', async () => {
    const jpeg = await new Jimp({ width: 100, height: 100, color: 0xffffffff }).getBuffer(JimpMime.jpeg);
    jest.mocked(downloadPublicImage).mockResolvedValue(jpeg);
    await service.inpaintWithRedBox(
      'https://assets.test/original.png', { x: 10, y: 10, w: 20, h: 20 }, 'a vase', 100, 100,
      'dola-seedream-5-0-pro-260628', '1:1', '1K', { outputFormat: 'jpeg' },
    );
    expect(uploadFile.mock.calls[1][0]).toMatchObject({ filename: expect.stringMatching(/\.jpg$/), buffer: jpeg, contentType: 'image/jpeg' });
    expect(Jimp.read).toHaveBeenCalledTimes(1);
    expect(downloadPublicImage).toHaveBeenCalledWith('https://provider.test/result.png');
  });

  it('uses the configured stored Base64 result without downloading or uploading it again', async () => {
    const png = await new Jimp({ width: 100, height: 100, color: 0x00000000 }).getBuffer(JimpMime.png);
    jest.mocked(extractImageResult).mockResolvedValue({ url: 'https://assets.test/final.png', b64Buffer: png, b64FileType: 'png', b64Filename: 'final.png' });
    const result = await service.inpaintWithRedBox(
      'https://assets.test/original.png', { x: 10, y: 10, w: 20, h: 20 }, 'a glass vase', 100, 100,
      'dola-seedream-5-0-pro-260628', '1:1', '1K', { background: 'transparent' },
    );
    expect(result.imageURL).toBe('https://assets.test/final.png');
    expect(uploadFile).toHaveBeenCalledTimes(1);
    expect(downloadPublicImage).toHaveBeenCalledTimes(1);
    expect(downloadPublicImage).not.toHaveBeenCalledWith('https://assets.test/final.png');
  });

  it('rejects layer decomposition before downloading or uploading inpaint inputs', async () => {
    await expect(service.inpaintWithRedBox(
      'https://assets.test/original.png', { x: 10, y: 10, w: 20, h: 20 }, 'separate layers', 100, 100,
      'dola-seedream-5-0-pro-260628', '1:1', '1K', { layerDecomposition: true },
    )).rejects.toThrow('通过图片生成任务提交');
    expect(uploadFile).not.toHaveBeenCalled();
    expect(buildImageEditRequest).not.toHaveBeenCalled();
  });

  it.each(['url', 'base64'])('saves the configured %s inpaint result and charges once without archiving it again', async (resultFormat) => {
    const finalUrl = 'https://assets.test/final.png';
    if (resultFormat === 'base64') {
      const png = await new Jimp({ width: 100, height: 100, color: 0x00000000 }).getBuffer(JimpMime.png);
      jest.mocked(extractImageResult).mockResolvedValue({ url: finalUrl, b64Buffer: png, b64FileType: 'png', b64Filename: 'final.png' });
    }
    const duplicateArchive = jest.fn().mockRejectedValue(new Error('duplicate result archive'));
    const userBalanceService = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn() };
    const picWishEntity = { save: jest.fn(async data => ({ id: 1, ...data })), update: jest.fn() };
    Object.assign(service, {
      userBalanceService,
      uploadService: { uploadBufferByConfiguredStorage: uploadFile, uploadFile: duplicateArchive },
      userConcurrencyService: { assertCanStartTask: jest.fn(), acquirePicLock: jest.fn().mockResolvedValue(true), releasePicLock: jest.fn() },
      globalConfigService: { getConfigs: jest.fn(async ([key]) => key === 'pic_integral_type' ? 'mjDraw' : 7) },
      picWishEntity,
    });
    const body = {
      imageUrl: 'https://assets.test/original.png', area: { x: 10, y: 10, w: 20, h: 20 }, prompt: 'a glass vase', imageWidth: 100, imageHeight: 100,
      model: 'dola-seedream-5-0-pro-260628', scale: '1:1', size: '1K', background: 'transparent', optimizePromptMode: 'fast', watermark: false, outputFormat: 'png',
    };
    const result = await service.modifyPic({ user: { id: 7 }, body } as any, body, 'inpaint');
    expect(jest.mocked(buildImageEditRequest).mock.calls[0][1]).toMatchObject({ background: 'transparent', optimizePromptMode: 'fast', watermark: false, outputFormat: 'png' });
    expect(result).toMatchObject({ imageURL: finalUrl, url: finalUrl, modifyImageUrl: finalUrl });
    expect(picWishEntity.save).toHaveBeenCalledTimes(1);
    expect(picWishEntity.save).toHaveBeenCalledWith(expect.objectContaining({ modifyImageUrl: finalUrl, responseJson: expect.stringContaining(finalUrl) }));
    expect(duplicateArchive).not.toHaveBeenCalled();
    expect(picWishEntity.update).not.toHaveBeenCalled();
    expect(uploadFile).toHaveBeenCalledTimes(resultFormat === 'base64' ? 1 : 2);
    expect(userBalanceService.deductFromBalance).toHaveBeenCalledTimes(1);
  });

  it('continues to archive upstream results for other picture operations', async () => {
    const archive = jest.fn().mockResolvedValue('https://assets.test/colorized.png');
    const picWishEntity = { save: jest.fn(async data => ({ id: 2, ...data })), update: jest.fn() };
    Object.assign(service, {
      colorizeImage: jest.fn().mockResolvedValue({ imageURL: 'https://provider.test/colorized.png', requestId: 'colorize-result' }),
      userBalanceService: { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn() },
      uploadService: { uploadFile: archive },
      userConcurrencyService: { assertCanStartTask: jest.fn(), acquirePicLock: jest.fn().mockResolvedValue(true), releasePicLock: jest.fn() },
      globalConfigService: { getConfigs: jest.fn(async ([key]) => key === 'pic_integral_type' ? 'mjDraw' : 7) },
      picWishEntity,
    });
    const body = { image_url: 'https://assets.test/original.png' };
    await service.modifyPic({ user: { id: 7 }, body } as any, body, 'colorize');
    expect(archive).toHaveBeenCalledTimes(1);
    expect(archive).toHaveBeenCalledWith('https://provider.test/colorized.png');
    expect(picWishEntity.update).toHaveBeenCalledWith({ taskId: 'colorize-result' }, { status: 1, modifyImageUrl: 'https://assets.test/colorized.png' });
  });

  it('rejects layer decomposition before taking a lock or touching the balance', async () => {
    const userBalanceService = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn() };
    const userConcurrencyService = { assertCanStartTask: jest.fn(), acquirePicLock: jest.fn(), releasePicLock: jest.fn() };
    Object.assign(service, { userBalanceService, userConcurrencyService });
    await expect(service.modifyPic({ user: { id: 7 } } as any, { layerDecomposition: true }, 'inpaint')).rejects.toThrow('通过图片生成任务提交');
    expect(userConcurrencyService.acquirePicLock).not.toHaveBeenCalled();
    expect(userConcurrencyService.releasePicLock).not.toHaveBeenCalled();
    expect(userBalanceService.deductFromBalance).not.toHaveBeenCalled();
  });
});
