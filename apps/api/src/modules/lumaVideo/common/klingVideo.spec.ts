import * as requestModule from '@/common/utils/baseRequest';
import Utils from './utils';

describe('Kling video requests', () => {
  const globalConfig = {
    getConfigs: jest.fn(async ([key]: string[]) => {
      if (key === 'kelingUrl') return 'https://www.modelsell.com';
      if (key === 'kelingToken') return 'sk-user';
      return null;
    }),
  } as any;

  afterEach(() => {
    jest.restoreAllMocks();
    globalConfig.getConfigs.mockClear();
  });

  it('creates a Kling 3.0 Turbo text task with the new task protocol', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      code: 0,
      data: { id: 'kling-turbo-text-1', status: 'created' },
    } as any);

    const result = await Utils.kelingTextCreateVideo(globalConfig, {
      model: 'kling-3.0-turbo',
      prompt: 'cat',
      duration: '3',
      resolution: '720p',
      aspect_ratio: '16:9',
      watermark: false,
      callback_url: 'https://example.com/callback',
      external_task_id: 'order-10001',
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://www.modelsell.com/kling/text-to-video/kling-3.0-turbo',
      method: 'POST',
      headers: { Authorization: 'Bearer sk-user', 'Content-Type': 'application/json' },
      data: {
        prompt: 'cat',
        options: {
          callback_url: 'https://example.com/callback',
          watermark_info: { enabled: false },
          external_task_id: 'order-10001',
        },
        settings: { duration: 3, resolution: '720p', aspect_ratio: '16:9' },
      },
    }));
    expect(result).toEqual(expect.objectContaining({ id: 'kling-turbo-text-1', state: 'processing', prompt: 'cat' }));
  });

  it('uses the official Kling path when kelingUrl points at api-beijing.klingai.com', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ data: { id: 'official-task-1' } } as any);
    const officialConfig = {
      getConfigs: jest.fn(async ([key]: string[]) => {
        if (key === 'kelingUrl') return 'https://api-beijing.klingai.com/';
        if (key === 'kelingToken') return 'official-key';
        return null;
      }),
    } as any;

    await Utils.kelingTextCreateVideo(officialConfig, {
      model: 'kling-3.0-turbo',
      prompt: 'cat',
      duration: '3',
      resolution: '720p',
      aspect_ratio: '16:9',
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://api-beijing.klingai.com/text-to-video/kling-3.0-turbo',
      headers: { Authorization: 'Bearer official-key', 'Content-Type': 'application/json' },
      data: {
        prompt: 'cat',
        options: { external_task_id: '', watermark_info: { enabled: false } },
        settings: { duration: 3, resolution: '720p', aspect_ratio: '16:9' },
      },
    }));
  });

  it('uses the official Kling task path when polling an official URL', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      data: { result: [{ id: 'official-task-1', status: 'processing' }] },
    } as any);
    const officialConfig = {
      getConfigs: jest.fn(async ([key]: string[]) => {
        if (key === 'kelingUrl') return 'https://api-beijing.klingai.com';
        if (key === 'kelingToken') return 'official-key';
        return null;
      }),
    } as any;

    await Utils.kelingGetVideoTaskInfo(officialConfig, 'official-task-1', 'text2video', 'kling-3.0-turbo');

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://api-beijing.klingai.com/tasks?task_ids=official-task-1',
    }));
  });

  it('creates a Kling 3.0 Turbo image task with a first frame', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ data: { id: 'kling-turbo-image-1' } } as any);

    const result = await Utils.kelingImageCreateVideo(globalConfig, {
      model: 'kling-3.0-turbo',
      prompt: 'make it move',
      image: 'https://cdn.example.com/start.jpg',
      duration: '10',
      resolution: '1080p',
      aspect_ratio: '9:16',
      watermark: true,
      callback_url: 'https://example.com/callback',
      external_task_id: '',
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://www.modelsell.com/kling/image-to-video/kling-3.0-turbo',
      data: {
        contents: [
          { type: 'prompt', text: 'make it move' },
          { type: 'first_frame', url: 'https://cdn.example.com/start.jpg' },
        ],
        settings: { resolution: '1080p', duration: 10 },
        options: {
          callback_url: 'https://example.com/callback',
          external_task_id: '',
          watermark_info: { enabled: true },
        },
      },
    }));
    expect(result.id).toBe('kling-turbo-image-1');
  });

  it('uses the official Kling image-to-video path', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ data: { id: 'official-image-task-1' } } as any);
    const officialConfig = {
      getConfigs: jest.fn(async ([key]: string[]) => {
        if (key === 'kelingUrl') return 'https://api-beijing.klingai.com';
        if (key === 'kelingToken') return 'official-key';
        return null;
      }),
    } as any;

    await Utils.kelingImageCreateVideo(officialConfig, {
      model: 'kling-3.0-turbo',
      prompt: 'make it move',
      image: 'https://cdn.example.com/start.jpg',
      duration: '10',
      resolution: '1080p',
      watermark: true,
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://api-beijing.klingai.com/image-to-video/kling-3.0-turbo',
      headers: { Authorization: 'Bearer official-key', 'Content-Type': 'application/json' },
      data: {
        contents: [
          { type: 'prompt', text: 'make it move' },
          { type: 'first_frame', url: 'https://cdn.example.com/start.jpg' },
        ],
        options: { external_task_id: '', watermark_info: { enabled: true } },
        settings: { resolution: '1080p', duration: 10 },
      },
    }));
  });

  it('rejects a Kling 3.0 Turbo image task without a first frame', async () => {
    await expect(
      Utils.kelingImageCreateVideo(globalConfig, {
        model: 'kling-3.0-turbo',
        prompt: 'make it move',
        image: '',
        duration: '10',
        resolution: '1080p',
      }),
    ).rejects.toThrow('Kling 3.0 Turbo 图生视频必须提供首帧图片');
  });

  it('fails clearly when the Turbo create response does not contain data.id', async () => {
    jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ data: { status: 'created' } } as any);

    await expect(
      Utils.kelingTextCreateVideo(globalConfig, {
        model: 'kling-3.0-turbo',
        prompt: 'cat',
        duration: '5',
      }),
    ).rejects.toThrow('Kling 3.0 Turbo 创建任务未返回 data.id');
  });

  it('queries and normalizes a completed Kling 3.0 Turbo task', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      code: 0,
      data: {
        result: [
          {
            id: 'kling-turbo-1',
            status: 'succeeded',
            task_result: { videos: [{ url: 'https://cdn.example.com/kling.mp4' }] },
          },
        ],
      },
    } as any);

    const result = await Utils.kelingGetVideoTaskInfo(globalConfig, 'kling-turbo-1', 'text2video', 'kling-3.0-turbo');

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://www.modelsell.com/kling/tasks?task_ids=kling-turbo-1',
      headers: { Authorization: 'Bearer sk-user' },
    }));
    expect(result).toEqual(expect.objectContaining({
      id: 'kling-turbo-1',
      state: 'completed',
      video: expect.objectContaining({ url: 'https://cdn.example.com/kling.mp4' }),
    }));
  });

  it('reads the video URL from the Modelsell outputs response', async () => {
    jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      code: 0,
      message: 'SUCCEED',
      data: [
        {
          id: 'kling-turbo-outputs-1',
          status: 'succeeded',
          outputs: [
            {
              type: 'video',
              id: 'video-1',
              url: 'https://cdn.example.com/outputs.mp4',
              duration: '5.041',
            },
          ],
        },
      ],
    } as any);

    const result = await Utils.kelingGetVideoTaskInfo(globalConfig, 'kling-turbo-outputs-1', 'text2video', 'kling-3.0-turbo');

    expect(result.state).toBe('completed');
    expect(result.video?.url).toBe('https://cdn.example.com/outputs.mp4');
  });

  it('keeps a direct Turbo task envelope when result contains the video payload', async () => {
    jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      data: {
        id: 'kling-turbo-direct-1',
        status: 'succeeded',
        result: { videos: [{ url: 'https://cdn.example.com/direct.mp4' }] },
      },
    } as any);

    const result = await Utils.kelingGetVideoTaskInfo(globalConfig, 'kling-turbo-direct-1', 'text2video', 'kling-3.0-turbo');

    expect(result.state).toBe('completed');
    expect(result.video?.url).toBe('https://cdn.example.com/direct.mp4');
  });

  it('uses the matching legacy capability when querying older Kling tasks', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      data: { task_id: 'legacy-image-1', task_status: 'processing' },
    } as any);

    await Utils.kelingGetVideoTaskInfo(globalConfig, 'legacy-image-1', 'image2video', 'kling-v2-6');

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://www.modelsell.com/kling/v1/videos/image2video/legacy-image-1',
    }));
  });

  it('normalizes uppercase task states returned by an upstream proxy', () => {
    expect(Utils.convertKeLingStatus('SUCCEEDED')).toBe('completed');
    expect(Utils.convertKeLingStatus('PROCESSING')).toBe('processing');
    expect(Utils.convertKeLingStatus('FAILED')).toBe('failed');
  });
});
