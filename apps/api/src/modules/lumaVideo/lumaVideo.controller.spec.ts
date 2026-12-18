import { lumaVideoController } from './lumaVideo.controller';
import Utils from './common/utils';

describe('lumaVideoController deletion', () => {
  it('passes a path id to the ownership-aware deletion service', async () => {
    const del = jest.fn().mockResolvedValue(true);
    const controller = new lumaVideoController(
      { del } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    const req = { user: { id: 7 } } as any;

    await controller.delById(10, req);

    expect(del).toHaveBeenCalledWith({ id: 10 }, req);
  });
});

describe('lumaVideoController last-frame streaming', () => {
  let now: number;
  let tick: () => Promise<void>;

  beforeEach(() => {
    now = Date.parse('2026-09-13T00:00:00Z');
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    jest.spyOn(global, 'setTimeout').mockImplementation(((callback, delay) => {
      if (delay === 30000) tick = callback;
      return {};
    }) as any);
    jest.spyOn(global, 'setInterval').mockReturnValue({} as any);
  });

  afterEach(() => jest.restoreAllMocks());

  async function openStream(info: any, uploadService: any = {}) {
    const entity = { findOne: jest.fn().mockResolvedValue({ userId: 7, ...info }), update: jest.fn().mockResolvedValue({ affected: 1 }) };
    const controller = new lumaVideoController(
      { getEntity: () => entity } as any,
      { getConfigs: jest.fn().mockResolvedValue('') } as any,
      uploadService,
      { runForOwner: (_id, callback) => callback() } as any,
      { stream: async (_req, response, id, load, progress) => {
        tick = async () => {
          const state = await progress(await load(), async () => {});
          response.write('data: ' + JSON.stringify({ id, ...state }));
          response.end();
        };
      } } as any,
    );
    const res = { setHeader: jest.fn(), write: jest.fn(), end: jest.fn() };
    await controller.stream('10', res as any, { user: { id: 7 } } as any);
    return { entity, res };
  }

  function completedPayload(res: any) {
    const payloads = res.write.mock.calls
      .map(([value]) => value as string)
      .filter(value => value.startsWith('data: '))
      .map(value => JSON.parse(value.slice(6)));
    return payloads.find(payload => payload.state === 'completed');
  }

  it.each([
    ['completed', 0],
    ['failed', 0],
  ])('includes the stored last frame when %s ends with a video URL', async (status, elapsed: number) => {
    const info = {
      id: 10, status, updatedAt: new Date(now + elapsed),
      video_url: 'https://example.com/stored.mp4', cover_url: 'https://example.com/cover.jpg',
      video_info: { last_frame_url: 'https://example.com/last.png' },
    };
    const { res } = await openStream(info);
    now += elapsed;
    await tick();

    expect(completedPayload(res)).toMatchObject({ videoUrl: info.video_url, lastFrameUrl: info.video_info.last_frame_url });
    expect(res.end).toHaveBeenCalledTimes(1);
  });

  it('does not substitute a video cover for an absent last frame', async () => {
    const { res } = await openStream({ id: 10, status: 'completed', updatedAt: new Date(now), video_url: 'https://example.com/stored.mp4', cover_url: 'https://example.com/cover.jpg' });
    await tick();
    expect(completedPayload(res)).toMatchObject({ coverUrl: 'https://example.com/cover.jpg', lastFrameUrl: null });
  });

  it('includes and persists the newly queried last frame after fallback upload', async () => {
    const taskInfo = {
      state: 'completed', last_frame_url: 'https://example.com/fallback-last.png',
      video: { url: 'https://example.com/upstream.mp4' },
    };
    jest.spyOn(Utils, 'seedanceGetVideoTaskInfo').mockResolvedValue(taskInfo as any);
    const uploadService = {
      uploadFile: jest.fn().mockResolvedValue('https://example.com/stored.mp4'),
      uploadFileFromUrl: jest.fn().mockResolvedValue('https://example.com/cover.jpg'),
    };
    const { res, entity } = await openStream({
      id: 10, status: 'processing', mode: 'seedanceModel', model: 'doubao-seedance-2-5-260628',
      luma_video_id: 'task-25', updatedAt: new Date(now - 6 * 60000),
    }, uploadService);
    await tick();

    expect(completedPayload(res)).toMatchObject({ videoUrl: 'https://example.com/stored.mp4', lastFrameUrl: taskInfo.last_frame_url });
    expect(entity.update).toHaveBeenLastCalledWith(expect.objectContaining({ id: 10, userId: 7, isDelete: 0 }), expect.objectContaining({ video_info: taskInfo, status: 'completed' }));
    expect(res.end).toHaveBeenCalledTimes(1);
  });
});
