import { AUDIO_MUSIC_TOOLS, audioMusicTaskIds, buildAudioMusicRequest, normalizeAudioMusicTask, unwrapAudioMusicResponse } from './audioMusic.contract';
import { AudioMusicService } from './audioMusic.service';

describe('Suno audio tools wire contract', () => {
  it('uses the lyrics route and retains the original prompt', () => {
    expect(buildAudioMusicRequest({ operation: 'lyrics', prompt: '春天的花' })).toMatchObject({ path: '/suno/submit/lyrics', model: 'suno_lyrics', payload: { prompt: '春天的花' } });
  });

  it('uses current v6 music with native stem fields', () => {
    expect(buildAudioMusicRequest({ operation: 'stem', clipId: 'clip_123', stemType: 'instrumental' })).toMatchObject({ path: '/suno/submit/music', payload: { mv: 'chirp-hawk', task: 'gen_stem', continue_clip_id: 'clip_123', stem_task: 'instrumental' } });
    expect(() => buildAudioMusicRequest({ operation: 'stem', clipId: '../another-user', stemType: 'vocals' })).toThrow('clip_id');
    expect(() => buildAudioMusicRequest({ operation: 'stem', clipId: 'clip_123', stemType: 'unknown' })).toThrow('人声或伴奏');
  });

  it('rejects currently unexposed tools before upstream work', () => {
    for (const operation of ['wav', 'timing', 'upload']) expect(() => buildAudioMusicRequest({ operation })).toThrow('未开放');
    expect(() => buildAudioMusicRequest({ operation: 'lyrics', prompt: 'x'.repeat(2001) })).toThrow('2000');
  });

  it('retains both task IDs from multi-task submits', () => {
    expect(audioMusicTaskIds(unwrapAudioMusicResponse({ code: 200, data: [{ task_id: 'a' }, { task_id: 'b' }] }))).toEqual(['a', 'b']);
    expect(audioMusicTaskIds(unwrapAudioMusicResponse({ code: 'success', data: 'public-task-id' }))).toEqual(['public-task-id']);
    expect(() => audioMusicTaskIds(['../../invalid'])).toThrow('任务 ID');
    expect(() => unwrapAudioMusicResponse({ code: 400, msg: 'unsupported' })).toThrow('unsupported');
  });

  it('normalizes persistent gateway tasks and preserves all stem files', () => {
    expect(normalizeAudioMusicTask({ status: 'SUCCESS', data: JSON.stringify([{ id: 'v', audio_url: 'https://cdn.test/v.mp3', stem_type: 'vocals' }, { id: 'i', audio_url: 'https://cdn.test/i.mp3', stem_type: 'instrumental' }]) })).toMatchObject({ state: 'success', outputs: [{ clipId: 'v', stemType: 'vocals' }, { clipId: 'i', stemType: 'instrumental' }] });
    expect(normalizeAudioMusicTask({ status: 'SUCCESS', data: { title: '春天', text: '[Verse]\n春天来了' } })).toMatchObject({ state: 'success', outputs: [{ title: '春天', text: '[Verse]\n春天来了' }] });
    expect(normalizeAudioMusicTask({ status: 'FAILURE', fail_reason: 'not available' })).toMatchObject({ state: 'failure', reason: 'not available' });
    expect(normalizeAudioMusicTask({ status: 'IN_PROGRESS' })).toMatchObject({ state: 'pending' });
    expect(normalizeAudioMusicTask({ status: 'SUCCESS', clips: { first: { id: 'v', audio_url: 'https://cdn.test/v.mp3' }, second: { id: 'i', audio_url: 'https://cdn.test/i.mp3' } } })).toMatchObject({ state: 'success', outputs: [{ clipId: 'v' }, { clipId: 'i' }] });
    expect(normalizeAudioMusicTask({ status: 'SUCCESS', data: { prompt: '[Verse]\nCity lights' } })).toMatchObject({ outputs: [{ text: '[Verse]\nCity lights' }] });
  });

  it('blocks unavailable gateway operations before creating or charging a task', async () => {
    const repo = { save: jest.fn() };
    const credentials = { resolveEnabled: jest.fn() };
    const settlement = { charge: jest.fn() };
    const service = new AudioMusicService(repo as any, {} as any, {} as any, {} as any, credentials as any, settlement as any);
    for (const operation of ['lyrics', 'stem']) {
      const tool = AUDIO_MUSIC_TOOLS.find(item => item.operation === operation);
      expect(tool).toMatchObject({ enabled: false, disabledReason: expect.any(String) });
      await expect(service.submit({ user: { id: 1 } } as any, { operation, prompt: 'dance', clipId: 'clip_123' })).rejects.toThrow('当前网关');
    }
    expect(repo.save).not.toHaveBeenCalled();
    expect(credentials.resolveEnabled).not.toHaveBeenCalled();
    expect(settlement.charge).not.toHaveBeenCalled();
  });
});
