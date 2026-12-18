import * as requestModule from '@/common/utils/baseRequest';
import Utils from './utils';

describe('Grok video requests', () => {
  const globalConfig = {
    getConfigs: jest.fn(async ([key]: string[]) => {
      if (key === 'grokUrl') return 'https://www.modelsell.com/';
      if (key === 'grokToken') return 'sk-grok-user';
      return null;
    }),
  } as any;

  afterEach(() => {
    jest.restoreAllMocks();
    globalConfig.getConfigs.mockClear();
  });

  it('creates a documented Grok video task', async () => {
    const request = jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({ id: 'grok-task-1', status: 'queued' } as any);

    const result = await Utils.grokCreateVideo(globalConfig, {
      model: 'grok-imagine-video',
      prompt: '在广场中央跳舞',
      aspect_ratio: '16:9',
      seconds: '6',
      resolution: '720p',
      custom_domain: 'true',
      reference_images: [{ url: 'http://media.example.com:9000/preview/reference.png' }],
      video: { url: 'http://media.example.com:9000/preview/reference.mp4' },
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://www.modelsell.com/v1/videos',
      method: 'POST',
      headers: { Authorization: 'Bearer sk-grok-user', 'Content-Type': 'application/json' },
      data: {
        model: 'grok-imagine-video',
        prompt: '在广场中央跳舞',
        seconds: '6',
        resolution: '720p',
        aspect_ratio: '16:9',
        custom_domain: 'true',
        reference_images: [{ url: 'http://media.example.com:9000/preview/reference.png' }],
        video: { url: 'http://media.example.com:9000/preview/reference.mp4' },
      },
    }));
    expect(result).toEqual(expect.objectContaining({ id: 'grok-task-1', state: 'processing' }));
  });

  it('normalizes a completed Grok video task', async () => {
    jest.spyOn(requestModule, 'baseRequest').mockResolvedValue({
      id: 'task_example_video_001',
      url: 'https://cdn.example.com/result.mp4',
      model: 'grok-imagine-video',
      usage: { cost_in_usd_ticks: 5600000000 },
      video: {
        url: 'https://cdn.example.com/result.mp4',
      },
      object: 'video',
      status: 'completed',
      seconds: '8',
      task_id: '00000000-0000-4000-8000-000000000001',
      duration: 8,
      progress: 100,
      video_url: 'https://cdn.example.com/result.mp4',
      request_id: '00000000-0000-4000-8000-000000000001',
    } as any);

    const result = await Utils.grokGetVideoTaskInfo(globalConfig, 'task_example_video_001');

    expect(result).toEqual(expect.objectContaining({
      id: 'task_example_video_001',
      state: 'completed',
      progress: 100,
      video: expect.objectContaining({
        url: 'https://cdn.example.com/result.mp4',
      }),
    }));
  });
});
