import { HttpException } from '@nestjs/common';
import { ModelDisplayConfigService } from './modelDisplayConfig.service';

describe('ModelDisplayConfigService LobeHub icons', () => {
  const repo = {
    findOne: jest.fn(),
    save: jest.fn(async (value) => value),
    find: jest.fn(),
  };
  const service = new ModelDisplayConfigService(repo as any);

  beforeEach(() => jest.clearAllMocks());

  test('accepts a LobeHub component identifier', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'image', model: 'example-image', displayName: 'Example', icon: 'ByteDance.Color',
    })).resolves.toMatchObject({ icon: 'ByteDance.Color' });
  });

  test('rejects image URLs and invalid identifiers', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'image', model: 'example-image', displayName: 'Example', icon: 'https://example.com/icon.png',
    })).rejects.toBeInstanceOf(HttpException);
  });

  test('accepts a video LobeHub identifier', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'video', model: 'example-video', displayName: 'Example', icon: 'Kling.Color',
    })).resolves.toMatchObject({ icon: 'Kling.Color' });
  });

  test('preserves Seedream advanced capabilities on administrator save', async () => {
    repo.findOne.mockResolvedValue(null);
    const capabilities = {
      supportsInteractiveEdit: true, supportsLayerDecomposition: true, supportsTransparentBackground: true,
      supportsWatermark: true, outputFormats: ['png', 'jpeg'], promptOptimizationModes: ['standard', 'fast'],
      sizes: ['2K', '1.5K', '1K'], maxRefImages: 10,
    };
    await expect(service.create({
      scene: 'image', model: 'dola-seedream-5-0-pro-260628', displayName: 'Seedream 5.0 Pro', capabilities,
    })).resolves.toMatchObject({ capabilities });
  });

  test('retains GPT Image 2.6 formats and advanced capabilities on administrator save', async () => {
    repo.findOne.mockResolvedValue(null);
    const capabilities = {
      sizes: ['auto', '1024x1024', '1536x1024', '1024x1536'], maxRefImages: 16,
      outputFormats: ['png', 'jpeg', 'webp', 'gif', 'svg'],
      qualities: ['auto', 'low', 'medium', 'high', 'xhigh', 'max'],
      complexities: ['low', 'medium', 'high'], backgrounds: ['auto', 'opaque', 'transparent'],
      moderationLevels: ['auto', 'low'], supportsCustomSize: true, supportsOutputCompression: true,
      supportsAnimation: true, supportsSvg: true, supportsMarkup: true, supportsMask: true,
      supportsStreaming: true, supportsTransparentBackground: true, maxOutputImages: 10, maxPartialImages: 3,
    };
    await expect(service.create({
      scene: 'image', model: 'gpt-image-2.6-flare', displayName: 'GPT Image 2.6 Flare', capabilities,
    })).resolves.toMatchObject({ capabilities });
  });

  test('filters unsupported image capability values without losing valid zero preview count', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.create({
      scene: 'image', model: 'gpt-image-2.6-sunburst', displayName: 'GPT Image 2.6 Sunburst',
      capabilities: { outputFormats: ['webp', 'svg', 'exe'], qualities: ['max', 'ultra'], complexities: ['low', 'auto'],
        backgrounds: ['auto', 'white'], moderationLevels: ['low', 'off'], maxPartialImages: 0 },
    })).resolves.toMatchObject({ capabilities: {
      outputFormats: ['webp', 'svg'], qualities: ['max'], complexities: ['low'],
      backgrounds: ['auto'], moderationLevels: ['low'], maxPartialImages: 0,
    } });
  });

  test('keeps admin-configured video runtime routing and input panel fields', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'video',
      model: 'custom-video-model',
      displayName: 'Custom Video',
      icon: 'ByteDance.Color',
      capabilities: {
        runtimeMode: 'seedanceModel',
        runtimeModel: 'upstream-model-id',
        inputSchema: 'generic-video',
      },
    })).resolves.toMatchObject({
      capabilities: {
        runtimeMode: 'seedanceModel',
        runtimeModel: 'upstream-model-id',
        inputSchema: 'generic-video',
      },
    });
  });

  test('keeps Grok reference input options in the video capability contract', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'video',
      model: 'grok-imagine-video',
      displayName: 'Grok Imagine Video',
      icon: 'XAI.Color',
      capabilities: {
        runtimeMode: 'grokModel',
        runtimeModel: 'grok-imagine-video',
        inputSchema: 'generic-video',
        ratios: ['16:9', '2:3', '3:2'],
        durations: [6, 10],
        resolutions: ['480p', '720p'],
        supportsRefImages: true,
        maxRefImages: 1,
        supportsRefVideo: true,
        maxRefVideos: 1,
      },
    })).resolves.toMatchObject({
      capabilities: {
        runtimeMode: 'grokModel',
        runtimeModel: 'grok-imagine-video',
        maxRefImages: 1,
        supportsRefVideo: true,
        maxRefVideos: 1,
      },
    });
  });

  test('rejects legacy video icon URLs', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'video', model: 'example-video', displayName: 'Example', icon: 'https://example.com/icon.png',
    })).rejects.toBeInstanceOf(HttpException);
  });

  test('retains Seedance 2.5 task and output capabilities', async () => {
    repo.findOne.mockResolvedValue(null);
    const capabilities = {
      runtimeMode: 'seedanceModel', runtimeModel: 'doubao-seedance-2-5-260628', inputSchema: 'generic-video',
      ratios: ['adaptive', '16:9'], durations: [-1, 4, 30], maxRefImages: 30, maxRefVideos: 10, maxRefAudios: 10,
      taskTypes: ['auto', 'reference', 'edit', 'extend'], supportsAutomaticDuration: true,
      outputFormats: ['mp4', 'mov'], supportsReturnLastFrame: true, supportsWebSearch: true, supportsAudioOnly: true,
    };
    await expect(service.create({ scene: 'video', model: 'seedance-2.5', displayName: 'Seedance 2.5', capabilities }))
      .resolves.toMatchObject({ capabilities });
  });

  test('filters stale Seedance parameter ranges when returning the public catalog', async () => {
    const row = { scene: 'video', model: 'doubao-seedance-2-0-fast-260128', capabilities: {
      durations: [5, 1, 2, 3, 10], resolutions: ['720p', '1080p'], supportsAudio: true, maxRefAudios: 0,
    } };
    repo.find.mockResolvedValue([row]);
    await expect(service.clientList('video')).resolves.toMatchObject([{ capabilities: { durations: [5, 10], resolutions: ['720p'], maxRefAudios: 3 } }]);
    expect(row.capabilities.durations).toContain(1);
  });

  test('filters invalid Seedance options on admin save as well as catalog read', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.create({ scene: 'video', model: 'doubao-seedance-2-0-mini-260615', displayName: 'Seedance Mini', capabilities: {
      durations: [1, 2, 3, 4, 10], resolutions: ['1080p', '480p'],
    } })).resolves.toMatchObject({ capabilities: { durations: [4, 10], resolutions: ['480p'] } });
  });

  test('creates a categorized chat model without a platform key', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.create({
      scene: 'chat',
      model: 'gpt-test',
      displayName: 'GPT Test',
      categoryId: 1,
      icon: 'OpenAI',
      capabilities: { maxModelTokens: 64000, maxResponseTokens: 2048 },
    })).resolves.toMatchObject({
      scene: 'chat',
      categoryId: 1,
      model: 'gpt-test',
      capabilities: { maxModelTokens: 64000, maxResponseTokens: 2048 },
    });
  });
});
