import axios from 'axios';
import { AudioMusicService } from './audioMusic.service';

jest.mock('axios');
// Exercise lifecycle recovery against a compatible gateway. Production
// availability and rejection before billing are covered by the contract suite.
jest.mock('./audioMusic.contract', () => {
  const actual = jest.requireActual('./audioMusic.contract');
  return { ...actual, AUDIO_MUSIC_TOOLS: actual.AUDIO_MUSIC_TOOLS.map(tool => ({ ...tool, enabled: ['music', 'lyrics', 'stem'].includes(tool.operation) })) };
});
jest.mock('@/common/utils/publicHttpTarget', () => ({
  ...jest.requireActual('@/common/utils/publicHttpTarget'),
  normalizePublicHttpTarget: jest.fn(async value => String(value).split('?')[0]),
  createPublicOnlyAgents: () => ({}),
}));

describe('Audio music task lifecycle on a compatible gateway', () => {
  let service: AudioMusicService;
  let rows: Map<number, any>;
  let repo: any;
  let balance: any;
  let upload: any;
  let settlement: any;
  const req: any = { user: { id: 7 }, modelsellCredential: { credentialId: 2, apiKey: 'test-key-a', baseUrl: 'https://provider.test' } };

  beforeEach(() => {
    jest.resetAllMocks();
    rows = new Map();
    repo = {
      save: jest.fn(async row => { const saved = { ...row, id: rows.size + 1 }; rows.set(saved.id, saved); return { ...saved }; }),
      findOne: jest.fn(async ({ where }) => { const row = rows.get(where.id); return row && Object.entries(where).every(([key, value]) => row[key] === value) ? { ...row } : null; }),
      update: jest.fn(async (where, changes) => {
        const conditions = typeof where === 'number' ? { id: where } : where;
        const row = rows.get(conditions.id);
        if (!row || !Object.entries(conditions).every(([key, value]) => row[key] === value)) return { affected: 0 };
        Object.assign(row, changes); return { affected: 1 };
      }),
      find: jest.fn(async () => []),
    };
    const config = { getConfigs: jest.fn(async () => ({ sunoProxyKey: 'platform-key', sunoProxyUrl: 'https://provider.test', sunoPrice: '3', suno_integral_type: 'mjDraw' })) };
    balance = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    upload = { uploadBufferByConfiguredStorage: jest.fn() };
    settlement = { charge: jest.fn(), refundFailed: jest.fn() };
    service = new AudioMusicService(repo, config as any, upload, balance, { resolveEnabled: jest.fn() } as any, settlement);
    jest.mocked(axios.post).mockResolvedValue({ data: { code: 'success', data: 'task-1' } } as any);
  });

  it('saves all submitted task IDs without ever persisting the provider key', async () => {
    jest.mocked(axios.post).mockResolvedValue({ data: { code: 200, data: [{ task_id: 'task-a' }, { task_id: 'task-b' }] } } as any);
    const result = await service.submit(req, { operation: 'lyrics', prompt: 'A flower song' });
    expect(result.status).toBe(1);
    expect((result as any).resultMetadata.taskIds).toEqual(['task-a', 'task-b']);
    expect(JSON.stringify(result)).not.toContain('test-key-a');
    expect(balance.deductFromBalance).not.toHaveBeenCalled();
    expect(axios.post).toHaveBeenCalledWith('https://provider.test/suno/submit/lyrics', { prompt: 'A flower song' }, expect.objectContaining({ maxRedirects: 0 }));
  });

  it('restores asynchronous lyrics once and enforces user ownership and key rotation', async () => {
    const pending = await service.submit(req, { operation: 'lyrics', prompt: 'A flower song' });
    await expect(service.task({ ...req, user: { id: 8 } }, pending.id)).rejects.toThrow('无权访问');
    await expect(service.task({ ...req, modelsellCredential: { ...req.modelsellCredential, apiKey: 'test-key-b' } }, pending.id)).rejects.toThrow('另一份 API Key');
    expect(axios.get).not.toHaveBeenCalled();
    jest.mocked(axios.get).mockResolvedValue({ data: { code: 'success', data: { status: 'SUCCESS', data: [{ title: 'Flower', text: '[Verse]\nFlowers bloom' }] } } } as any);
    const [first, second] = await Promise.all([service.task(req, pending.id), service.task(req, pending.id)]);
    expect(first.status).toBe(2); expect(second.status).toBe(2);
    expect(first.text).toBe('[Verse]\nFlowers bloom');
    expect((first as any).resultMetadata.outputs).toHaveLength(1);
    await service.task(req, pending.id);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  it('charges once and refunds a failed platform task once across repeated polls', async () => {
    const platformReq = { user: { id: 7 } } as any;
    const pending = await service.submit(platformReq, { operation: 'stem', clipId: 'clip-a', stemType: 'vocals' });
    expect(settlement.charge).toHaveBeenCalledTimes(1);
    expect(settlement.charge).toHaveBeenCalledWith(pending.id);
    jest.mocked(axios.get).mockResolvedValue({ data: { code: 'success', data: { status: 'FAILURE', fail_reason: 'Stem not supported' } } } as any);
    const result = await service.task(platformReq, pending.id);
    expect(result.status).toBe(3);
    await service.task(platformReq, pending.id);
    expect(settlement.refundFailed).toHaveBeenCalledTimes(1);
    expect(settlement.refundFailed).toHaveBeenCalledWith(pending.id);
    expect(rows.get(pending.id).requestMetadata).toMatchObject({ charged: true, billingRelatedId: `audio_music_${pending.id}`, refundPending: true });
  });

  it('keeps a transient fetch failure retryable without a refund', async () => {
    const pending = await service.submit(req, { operation: 'lyrics', prompt: 'A song' });
    jest.mocked(axios.get).mockRejectedValue(new Error('temporary outage'));
    await expect(service.task(req, pending.id)).rejects.toThrow('temporary outage');
    expect(rows.get(pending.id).status).toBe(1);
    expect(balance.refundByRelatedId).not.toHaveBeenCalled();
  });

  it('preserves signed audio URLs and raw bytes while archiving every stem output', async () => {
    const pending = await service.submit(req, { operation: 'stem', clipId: 'clip-a', stemType: 'vocals' });
    const signedUrl = 'https://cdn.test/song.mp3?token=signed&a=1';
    const buffer = Buffer.from('ID3original-audio-bytes');
    jest.mocked(axios.get)
      .mockResolvedValueOnce({ data: { code: 'success', data: { status: 'SUCCESS', data: [{ id: 'vocal-1', audio_url: signedUrl, stem_type: 'vocals' }, { id: 'vocal-2', audio_url: 'https://cdn.test/second.mp3?sig=2' }] } } } as any)
      .mockResolvedValue({ data: buffer } as any);
    upload.uploadBufferByConfiguredStorage.mockResolvedValue({ storageType: 'local', url: 'https://site.test/audio/stem.mp3' });
    const result = await service.task(req, pending.id);
    expect(result.status).toBe(2);
    expect((result as any).resultMetadata.outputs).toHaveLength(2);
    expect(axios.get).toHaveBeenNthCalledWith(2, signedUrl, expect.objectContaining({ responseType: 'arraybuffer', maxRedirects: 0 }));
    expect((jest.mocked(axios.get).mock.calls[1][1] as any).headers?.Authorization).toBeUndefined();
    expect(upload.uploadBufferByConfiguredStorage).toHaveBeenCalledTimes(2);
    expect(upload.uploadBufferByConfiguredStorage).toHaveBeenCalledWith(expect.objectContaining({ buffer, contentType: 'audio/mpeg' }));
  });

  it('rejects unsupported tools before saving, charging or making provider requests', async () => {
    await expect(service.submit(req, { operation: 'upload' })).rejects.toThrow('未开放');
    expect(repo.save).not.toHaveBeenCalled();
    expect(balance.deductFromBalance).not.toHaveBeenCalled();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('persists a failed refund for durable compensation instead of losing the intent', async () => {
    const platformReq = { user: { id: 7 } } as any;
    const pending = await service.submit(platformReq, { operation: 'lyrics', prompt: 'A song' });
    settlement.refundFailed.mockRejectedValue(new Error('temporary transaction failure'));
    jest.mocked(axios.get).mockResolvedValue({ data: { code: 'success', data: { status: 'FAILURE', fail_reason: 'Provider error' } } } as any);
    const result = await service.task(platformReq, pending.id);
    expect(result.status).toBe(3);
    expect((result as any).requestMetadata.refundPending).toBe(true);
    expect(result.errorMessage).toBe('Provider error');
    expect(balance.refundByRelatedId).not.toHaveBeenCalled();
  });

  it('settles fractional configured prices as whole ledger points', async () => {
    const config = { getConfigs: async () => ({ sunoProxyKey: 'platform-key', sunoProxyUrl: 'https://provider.test', sunoPrice: '2.5', suno_integral_type: 'mjDraw' }) };
    const priced = new AudioMusicService(repo, config as any, upload, balance, {} as any, settlement);
    const pending = await priced.submit({ user: { id: 7 } } as any, { operation: 'lyrics', prompt: 'A song' });
    expect(balance.validateBalanceForUser).toHaveBeenCalledWith(7, 'mjDraw', 3);
    expect(settlement.charge).toHaveBeenCalledWith(pending.id);
    expect((pending as any).requestMetadata.price).toBe(3);
  });
});
