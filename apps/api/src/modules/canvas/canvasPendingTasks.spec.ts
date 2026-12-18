import { CanvasService } from './canvas.service';

function makeSvc(overrides: any = {}) {
  const midjourneyRepo: any = {
    createQueryBuilder: jest.fn(),
  };
  const lumaVideoRepo: any = {
    createQueryBuilder: jest.fn(),
  };
  const sunoRepo: any = {
    createQueryBuilder: jest.fn(),
  };
  const redisClient: any = {
    sAdd: jest.fn().mockResolvedValue(1),
    expire: jest.fn().mockResolvedValue(1),
    sIsMember: jest.fn().mockResolvedValue(false),
  };
  const redis: any = {
    getClient: () => redisClient,
  };
  const svc: any = new (CanvasService as any)(
    {},
    {},
    {},
    {},
    {},
    {},
    {},
    midjourneyRepo,
    lumaVideoRepo,
    sunoRepo,
    {},
    {},
    redis,
    {},
    {},
    {},
  );
  svc.detail = jest.fn().mockResolvedValue({ canvasId: 'c1' });
  Object.assign(svc, overrides);
  return { svc, redisClient, midjourneyRepo, lumaVideoRepo, sunoRepo };
}

describe('CanvasService pending task consume', () => {
  test('restores final retry source expiry with the public source task and permitted outputs', () => {
    const { svc } = makeSvc();
    const result = svc.buildVideoResult({ userId: 7, mode: 'seedanceModel', model: 'doubao-seedance-2-5-260628', luma_video_id: 'task_gateway_final', video_url: 'https://example.com/final.mov', createdAt: '2026-10-12T00:00:00Z',
      video_info: { draft: false, draft_task_id: 'task_gateway_draft', draft_source_created_at: '2026-10-06T00:00:00Z', created_at: '2026-10-12T00:00:00Z', catalogModel: 'seedance-2.5', output_format: 'mov', return_last_frame: true, watermark: false } });
    expect(result).toMatchObject({ taskId: 'task_gateway_final', draft: false, draft_task_id: 'task_gateway_draft', draftSourceCreatedAt: '2026-10-06T00:00:00.000Z', model: 'doubao-seedance-2-5-260628', catalogModel: 'seedance-2.5', userId: 7, output_format: 'mov', return_last_frame: true, watermark: false });
  });
  test('consumePendingTask writes a Redis set member without touching database schema', async () => {
    const { svc, redisClient } = makeSvc();

    const out = await svc.consumePendingTask({ user: { id: 1 } }, {
      canvasId: 'c1',
      type: 'image',
      dbId: '10',
      taskId: 'task-a',
      canvasNodeId: 'node-a',
      resultKey: 'image:node-a:10:https://cdn.example.com/a.png',
    });

    expect(out).toEqual({ ok: true });
    expect(redisClient.sAdd).toHaveBeenCalledWith(
      'set:canvas:c1:consumed-pending-tasks',
      'image:node-a:10:https://cdn.example.com/a.png',
    );
    expect(redisClient.expire).toHaveBeenCalledWith('set:canvas:c1:consumed-pending-tasks', 48 * 60 * 60);
  });

  test('filterConsumedPendingRows keeps active tasks and filters consumed terminal tasks', async () => {
    const { svc, redisClient } = makeSvc();
    redisClient.sIsMember.mockImplementation(async (_key: string, member: string) => member.includes('done-image'));
    const rows = [
      {
        type: 'image',
        dbId: '1',
        taskId: 'task-1',
        canvasId: 'c1',
        canvasNodeId: 'node-a',
        status: 'success',
        result: { imageUrl: 'https://cdn.example.com/done-image.png' },
        updatedAt: new Date().toISOString(),
      },
      {
        type: 'video',
        dbId: '2',
        taskId: 'task-2',
        canvasId: 'c1',
        canvasNodeId: 'node-b',
        status: 'success',
        result: { videoUrl: 'https://cdn.example.com/new-video.mp4' },
        updatedAt: new Date().toISOString(),
      },
      {
        type: 'image',
        dbId: '3',
        taskId: 'task-3',
        canvasId: 'c1',
        canvasNodeId: 'node-c',
        status: 'processing',
        result: { imageUrl: 'https://cdn.example.com/done-image.png' },
        updatedAt: new Date().toISOString(),
      },
    ];

    const filtered = await svc.filterConsumedPendingRows('c1', rows);

    expect(filtered.map((row: any) => row.canvasNodeId)).toEqual(['node-b', 'node-c']);
  });
});
