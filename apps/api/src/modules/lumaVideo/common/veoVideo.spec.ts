import * as requestModule from '@/common/utils/baseRequest';
import Utils from './utils';

function createGlobalConfig(token = 'sk-user') {
  return {
    getConfigs: jest.fn(async ([key]: string[]) => {
      if (key === 'veoUrl') return 'https://www.modelsell.com';
      if (key === 'veoToken') return token;
      return null;
    }),
  } as any;
}

describe('Veo Modelsell Omni video requests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates text and image videos with the documented omni-fast request', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ id: 'video-1', status: 'queued' } as any);

    const result = await Utils.veoCreateVideo(createGlobalConfig(), {
      prompt: '可爱的鹦鹉',
      model: 'veo3.1-components',
      seconds: 8,
      aspect_ratio: '16:9',
      resolution: '720p',
      images: ['https://example.com/parrot.jpg'],
    });

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://www.modelsell.com/v1/videos',
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer sk-user' }),
        data: {
          model: 'omni-fast',
          prompt: '可爱的鹦鹉',
          seconds: '8',
          aspect_ratio: '16:9',
          resolution: '720p',
          images: ['https://example.com/parrot.jpg'],
        },
      }),
    );
    expect(result.id).toBe('video-1');
  });

  it('passes first and last frames without dropping generation settings', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ task_id: 'video-frames' } as any);

    await Utils.veoCreateVideo(createGlobalConfig(), {
      prompt: '从白天过渡到夜晚',
      seconds: '12',
      aspect_ratio: '9:16',
      resolution: '1080p',
      first_image_url: 'https://example.com/first.jpg',
      last_image_url: 'https://example.com/last.jpg',
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        model: 'omni-fast',
        seconds: '12',
        aspect_ratio: '9:16',
        resolution: '1080p',
        first_image_url: 'https://example.com/first.jpg',
        last_image_url: 'https://example.com/last.jpg',
      }),
    }));
  });

  it('uses omni-fast-v2v and the preferred video field for reference videos', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ task_id: 'video-2', status: 'queued' } as any);

    await Utils.veoCreateVideo(createGlobalConfig('Bearer sk-user'), {
      prompt: '延长这个镜头',
      model: 'veo3.1',
      video_url: 'https://example.com/source.mp4',
      aspect_ratio: '9:16',
    });

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://www.modelsell.com/v1/videos',
        headers: expect.objectContaining({ Authorization: 'Bearer sk-user' }),
        data: expect.objectContaining({
          model: 'omni-fast-v2v',
          video: 'https://example.com/source.mp4',
          aspect_ratio: '9:16',
        }),
      }),
    );
  });

  it('queries and normalizes the documented Omni video response', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      id: 'request-3',
      data: [
        {
          url: 'https://download.example.com/v1/videos/video-3/content',
          revised_prompt: '小猫在游泳',
        },
      ],
      task_id: 'video-3',
      status: 'completed',
      progress: 100,
      video_url: 'https://example.com/result.mp4',
    } as any);

    const result = await Utils.veoGetVideoTaskInfo(createGlobalConfig(), 'video-3');

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://www.modelsell.com/v1/videos/video-3',
        method: 'GET',
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({
        id: 'video-3',
        state: 'completed',
        progress: 100,
        prompt: '小猫在游泳',
        video: expect.objectContaining({ url: 'https://example.com/result.mp4' }),
      }),
    );
  });

  it('falls back to the Omni content URL when video_url is not available', async () => {
    jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      task_id: 'video-4',
      status: 'completed',
      progress: 100,
      data: [{ url: 'https://download.example.com/v1/videos/video-4/content' }],
    } as any);

    const result = await Utils.veoGetVideoTaskInfo(createGlobalConfig(), 'video-4');

    expect(result.state).toBe('completed');
    expect(result.video?.url).toBe('https://download.example.com/v1/videos/video-4/content');
  });
});
