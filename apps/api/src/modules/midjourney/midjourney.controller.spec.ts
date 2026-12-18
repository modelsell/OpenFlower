import { MidjourneyController } from './midjourney.controller';

describe('image task SSE layer results', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const layers = [
    { url: 'https://assets.example.com/base.jpeg', cosUrl: 'https://assets.example.com/base.jpeg', z_index: 0, output_format: 'jpeg', size: '2048x2048' },
    { url: 'https://assets.example.com/title.png', cosUrl: 'https://assets.example.com/title.png', z_index: 1, output_format: 'png', name: 'title', bounding_box: { absolute: [100, 100, 400, 200] } },
  ];
  const usage = { generated_images: 2 };
  const svgUsage = { model: 'author', output_tokens: 15 };

  test.each(['task', 'by-id', 'local-record'])('returns complete layer metadata on the %s stream', async (mode) => {
    const service = {
      midjourneyEntity: { findOne: jest.fn().mockResolvedValue({ status: 3 }) },
      getRecordById: jest.fn().mockResolvedValue({ status: 3, message_id: mode === 'local-record' ? null : 'message-layers', fileInfo: JSON.stringify({ images: layers, layers, usage, svg_usage: svgUsage }), layers, usage }),
      getMessage: jest.fn().mockResolvedValue({ status: 'SUCCESS', progress: '100%', imageUrl: layers[0].url, imageUrls: layers, images: layers, layers, usage, svg_usage: svgUsage }),
    };
    const scopedService = { ...service, requireActiveDraw: (_actor: number, target: any) =>
      target.id ? service.getRecordById() : service.midjourneyEntity.findOne() };
    const controller = new MidjourneyController(scopedService as any);
    const events: any[] = [];
    const stream = mode === 'task' ? controller.sseTaskProgress({ user: { id: 1 } } as any, 'message-layers') : controller.sseTaskProgressById({ user: { id: 1 } } as any, '27');
    const subscription = stream.subscribe(event => events.push(event));
    await jest.advanceTimersByTimeAsync(5000);
    const result = events.find(event => event.type === 'result')?.data;
    expect(result.layers).toEqual(layers);
    expect(result.images).toEqual(layers);
    expect(result.usage).toEqual(usage);
    expect(result.svg_usage).toEqual(svgUsage);
    expect(result.imageUrl).toBe(layers[0].url);
    expect(events.some(event => event.type === 'done')).toBe(true);
    subscription.unsubscribe();
  });

  test.each([
    ['task', undefined, false],
    ['task', undefined, true],
    ['task', [], true],
    ['by-id', undefined, true],
    ['by-id', undefined, false],
    ['by-id', [], true],
    ['local-record', [], false],
  ] as [string, any[] | undefined, boolean][])('restores stored layers on %s when response layers=%j and URLs present=%s', async (mode, responseLayers, hasUrls) => {
    const record = { status: 3, message_id: mode === 'local-record' ? null : 'message-layers', fileInfo: JSON.stringify({ cosUrl: layers[0].url, images: layers, layers, usage, svg_usage: svgUsage }), layers: [], usage: {} };
    const service = {
      midjourneyEntity: { findOne: jest.fn().mockResolvedValue(record) },
      getRecordById: jest.fn().mockResolvedValue(record),
      getMessage: jest.fn().mockResolvedValue({ status: 'SUCCESS', progress: '100%', layers: responseLayers, usage: {}, ...(hasUrls ? { imageUrl: layers[0].url, imageUrls: layers, images: [] } : {}) }),
    };
    const scopedService = { ...service, requireActiveDraw: (_actor: number, target: any) =>
      target.id ? service.getRecordById() : service.midjourneyEntity.findOne() };
    const controller = new MidjourneyController(scopedService as any);
    const events: any[] = [];
    const stream = mode === 'task' ? controller.sseTaskProgress({ user: { id: 1 } } as any, 'message-layers') : controller.sseTaskProgressById({ user: { id: 1 } } as any, '27');
    const subscription = stream.subscribe(event => events.push(event));
    await jest.advanceTimersByTimeAsync(5000);
    const result = events.find(event => event.type === 'result')?.data;
    expect(result.layers).toEqual(layers);
    expect(result.images).toEqual(layers);
    expect(result.usage).toEqual(usage);
    expect(result.svg_usage).toEqual(svgUsage);
    expect(result.imageUrl).toBe(layers[0].url);
    expect(result.imageUrls).toEqual(layers);
    subscription.unsubscribe();
  });
});
