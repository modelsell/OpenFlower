import { TASK_TABLES, getTaskTableMeta, ALL_TASK_TYPES, TaskType } from './taskTables';

describe('taskTables metadata', () => {
  test('exposes 5 task types in fixed order', () => {
    expect(ALL_TASK_TYPES).toEqual(['image', 'video', 'imageproc', 'music', '3d']);
  });

  test('image (midjourney): status 3 success, 4/5 fail, 1/2 in-progress, reasonField failedReason', () => {
    const m = getTaskTableMeta('image');
    expect(m.label).toBe('生图');
    expect(m.statusKind).toBe('mj-num');
    expect(m.successStatus).toBe(3);
    expect(m.failStatuses).toEqual([4, 5]);
    expect(m.inProgressStatuses).toEqual([1, 2]);
    expect(m.reasonField).toBe('failedReason');
    expect(m.modelField).toBe('model');
    expect(m.hasFailureReason).toBe(true);
  });

  test('video (luma_video): completed success, failed fail, pending/processing in-progress, reasonField failed_reason', () => {
    const m = getTaskTableMeta('video');
    expect(m.label).toBe('视频');
    expect(m.statusKind).toBe('luma-str');
    expect(m.successStatus).toBe('completed');
    expect(m.failStatuses).toEqual(['failed']);
    expect(m.inProgressStatuses).toEqual(['pending', 'processing']);
    expect(m.reasonField).toBe('failed_reason');
    expect(m.modelField).toBe('model');
    expect(m.hasFailureReason).toBe(true);
  });

  test('imageproc (replicate): succeeded/failed, reasonField failed_reason, modelField type', () => {
    const m = getTaskTableMeta('imageproc');
    expect(m.label).toBe('图片处理');
    expect(m.successStatus).toBe('succeeded');
    expect(m.failStatuses).toEqual(['failed']);
    expect(m.inProgressStatuses).toEqual(['starting']);
    expect(m.reasonField).toBe('failed_reason');
    expect(m.modelField).toBe('type');
    expect(m.hasFailureReason).toBe(true);
  });

  test('music (suno): status 3 success, 4/5 fail, NO reasonField', () => {
    const m = getTaskTableMeta('music');
    expect(m.label).toBe('音乐');
    expect(m.statusKind).toBe('suno-num');
    expect(m.successStatus).toBe(3);
    expect(m.failStatuses).toEqual([4, 5]);
    expect(m.reasonField).toBeNull();
    expect(m.hasFailureReason).toBe(false);
  });

  test('3d (modeling): success/failed, reasonField failed_reason', () => {
    const m = getTaskTableMeta('3d');
    expect(m.label).toBe('3D');
    expect(m.statusKind).toBe('modeling-str');
    expect(m.successStatus).toBe('success');
    expect(m.failStatuses).toEqual(['failed', 'cancelled', 'banned', 'expired']);
    expect(m.reasonField).toBe('failed_reason');
    expect(m.modelField).toBe('model');
    expect(m.hasFailureReason).toBe(true);
  });

  test('getTaskTableMeta throws on unknown type', () => {
    expect(() => getTaskTableMeta('unknown' as TaskType)).toThrow();
  });
});
