import { assertSeedanceDraftSource, mergeSeedanceVideoInfo, seedanceCreatedAt, seedanceTaskMetadata } from './seedanceDraft';

const now = Date.parse('2026-10-12T00:00:00Z');
const context = { userId: 7, ownerUserId: 7, model: 'doubao-seedance-2-5-260628', baseUrl: 'https://modelsell.cc' };
const draft = () => ({ userId: 7, modelsellOwnerUserId: 7, model: context.model, mode: 'seedanceModel', status: 'completed', luma_video_id: 'task_gateway_draft', isDelete: 0,
  video_info: { id: 'task_gateway_draft', draft: true, created_at: '2026-10-06T00:00:00Z', duration: 8, seedance_account_context: { ownerUserId: 7, baseUrl: context.baseUrl } } });

describe('Seedance stored draft lifecycle', () => {
  test('accepts only a completed own draft on the original execution account and model', () => {
    expect(assertSeedanceDraftSource(draft(), context, now)).toMatchObject({ draft: true, duration: 8 });
    for (const input of [null, { ...draft(), userId: 8 }, { ...draft(), isDelete: 1 }]) expect(() => assertSeedanceDraftSource(input, context, now)).toThrow('不存在或无权');
    expect(() => assertSeedanceDraftSource({ ...draft(), status: 'processing' }, context, now)).toThrow('成功后');
    expect(() => assertSeedanceDraftSource({ ...draft(), video_info: { ...draft().video_info, draft: false } }, context, now)).toThrow('来源必须');
    expect(() => assertSeedanceDraftSource(draft(), { ...context, ownerUserId: null }, now)).toThrow('Modelsell 账号');
    expect(() => assertSeedanceDraftSource(draft(), { ...context, baseUrl: 'https://other.example.com' }, now)).toThrow('Modelsell 账号');
    expect(() => assertSeedanceDraftSource(draft(), { ...context, model: 'dreamina-seedance-2-5-260628' }, now)).toThrow('模型一致');
  });

  test('expires exactly seven days after upstream creation, irrespective of completion time', () => {
    expect(() => assertSeedanceDraftSource(draft(), context, Date.parse('2026-10-13T00:00:00Z') - 1)).not.toThrow();
    expect(() => assertSeedanceDraftSource(draft(), context, Date.parse('2026-10-13T00:00:00Z'))).toThrow('7 天');
    expect(seedanceCreatedAt(1791244800)).toBe('2026-10-06T00:00:00.000Z');
  });

  test('preserves local draft identity and request metadata while adding polling output', () => {
    const stored = { ...draft().video_info, draft_task_id: 'task_source', catalogModel: 'seedance-2.5', output_format: 'mov', return_last_frame: false };
    const merged = mergeSeedanceVideoInfo(stored, { id: 'cgt-private', draft: false, draft_task_id: 'cgt-private-source', state: 'completed', video: { url: 'https://example.com/draft.mp4' }, created_at: '2026-10-12T00:00:00Z' });
    expect(merged).toMatchObject({ ...stored, state: 'completed', created_at: '2026-10-06T00:00:00.000Z' });
    expect(seedanceTaskMetadata({ ...draft(), video_info: merged })).toMatchObject({ taskId: 'task_gateway_draft', model: context.model, catalogModel: 'seedance-2.5', userId: 7, draft: true, draftCreatedAt: '2026-10-06T00:00:00.000Z' });
  });

  test('uses the earlier actual gateway timestamp when creation initially used a local fallback', () => {
    expect(mergeSeedanceVideoInfo({ draft: true, created_at: '2026-10-12T00:00:00Z' }, { created_at: 1791244800 }).created_at).toBe('2026-10-06T00:00:00.000Z');
    expect(mergeSeedanceVideoInfo({ created_at: '2026-10-06T00:00:00Z' }, {}).created_at).toBe('2026-10-06T00:00:00.000Z');
  });

  test('keeps the original source expiry separate from final creation during polling and retries', () => {
    const stored = { ...draft().video_info, draft: false, draft_task_id: 'task_gateway_draft', draft_source_created_at: '2026-10-06T00:00:00Z', created_at: '2026-10-12T00:00:00Z', catalogModel: 'seedance-2.5' };
    const merged = mergeSeedanceVideoInfo(stored, { draft_source_created_at: '2026-10-12T00:00:00Z', created_at: '2026-10-12T00:00:00Z', state: 'completed' });
    expect(merged.draft_source_created_at).toBe('2026-10-06T00:00:00Z');
    expect(seedanceTaskMetadata({ ...draft(), luma_video_id: 'task_gateway_final', video_info: merged })).toMatchObject({ taskId: 'task_gateway_final', draft: false, draft_task_id: 'task_gateway_draft', draftCreatedAt: '2026-10-12T00:00:00.000Z', draftSourceCreatedAt: '2026-10-06T00:00:00.000Z', catalogModel: 'seedance-2.5' });
    expect(seedanceTaskMetadata({ ...draft(), video_info: { draft: false, draft_task_id: 'task_gateway_draft' } }).draftSourceCreatedAt).toBeUndefined();
  });
});
