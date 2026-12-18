import axios from 'axios';
import { AudioModelService } from './audioModel.service';

jest.mock('axios');

describe('AudioModelService MiMo audio', () => {
  const settlement: any = { charge: jest.fn().mockResolvedValue(1), refundFailed: jest.fn() };
  beforeEach(() => jest.clearAllMocks());

  it('deletes only a generation owned by the current user', async () => {
    const generationRepo: any = { findOne: jest.fn().mockResolvedValue({ id: 42, userId: 7, status: 2 }), delete: jest.fn().mockResolvedValue({ affected: 1 }) };
    const service = new AudioModelService({} as any, generationRepo, {} as any, {} as any, {} as any);

    await expect(service.deleteGeneration({ user: { id: 7 } } as any, 42)).resolves.toBe('音频记录删除成功');

    expect(generationRepo.findOne).toHaveBeenCalledWith({ where: { id: 42, userId: 7 } });
    expect(generationRepo.delete).toHaveBeenCalledWith(expect.objectContaining({ id: 42, userId: 7, status: expect.any(Object), requestMetadata: expect.any(Object) }));
  });

  it('does not reveal or delete another user generation', async () => {
    const generationRepo: any = { findOne: jest.fn().mockResolvedValue(null), delete: jest.fn().mockResolvedValue({ affected: 0 }) };
    const service = new AudioModelService({} as any, generationRepo, {} as any, {} as any, {} as any);

    await expect(service.deleteGeneration({ user: { id: 7 } } as any, 99)).rejects.toThrow('不存在或无权删除');

    expect(generationRepo.delete).not.toHaveBeenCalled();
  });

  it('uses the official chat-completions audio contract and persists decoded audio', async () => {
    const modelRepo: any = {
      findOne: jest.fn().mockResolvedValue({
        mode: 'tts', model: 'mimo-v2.5-tts', displayName: 'MiMo V2.5 TTS', price: 2,
        capabilities: { voices: ['mimo_default', '茉莉'], outputFormats: ['wav', 'mp3'] },
      }),
    };
    const generationRepo: any = {
      save: jest.fn().mockResolvedValue({ id: 12 }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      findOne: jest.fn().mockResolvedValue({ id: 12, status: 2, audioUrl: 'https://cdn.example/audio.wav' }),
    };
    const config: any = { getConfigs: jest.fn(async (keys: string[]) => keys.length === 1 ? 'mjDraw' : ({ mimoApiKey: 'secret', mimoApiBaseUrl: 'https://api.xiaomimimo.com' })) };
    const upload: any = { uploadBufferByConfiguredStorage: jest.fn().mockResolvedValue({ url: 'https://cdn.example/audio.wav' }) };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    (axios.post as jest.Mock).mockResolvedValue({ data: { id: 'chat-id', choices: [{ message: { audio: { id: 'audio-id', data: Buffer.from('wav-bytes').toString('base64') } } }], usage: { total_tokens: 9 } } });
    const service = new AudioModelService(modelRepo, generationRepo, config, upload, balance, undefined, settlement);

    await service.generate({ user: { id: 7 } } as any, { model: 'mimo-v2.5-tts', text: '你好', voice: '茉莉', format: 'wav', instruction: '温柔地说' });

    expect(axios.post).toHaveBeenCalledWith('https://api.xiaomimimo.com/v1/chat/completions', {
      model: 'mimo-v2.5-tts',
      messages: [{ role: 'user', content: '温柔地说' }, { role: 'assistant', content: '你好' }],
      audio: { format: 'wav', voice: '茉莉' },
      stream: false,
    }, expect.objectContaining({ headers: { 'api-key': 'secret', 'Content-Type': 'application/json' } }));
    expect(upload.uploadBufferByConfiguredStorage).toHaveBeenCalledWith(expect.objectContaining({ buffer: Buffer.from('wav-bytes'), contentType: 'audio/wav' }));
    expect(settlement.charge).toHaveBeenCalledWith(12);
    expect(generationRepo.update).toHaveBeenCalledWith(12, expect.objectContaining({ requestMetadata: expect.objectContaining({ price: 2, integralType: 'mjDraw', billingRelatedId: 'audio_12' }) }));
    expect(balance.deductFromBalance).not.toHaveBeenCalled();
    expect(generationRepo.update).toHaveBeenCalledWith({ id: 12, status: 1 }, expect.objectContaining({ status: 2, upstreamId: 'audio-id' }));
  });

  it('refunds a charged generation when MiMo fails', async () => {
    const modelRepo: any = { findOne: jest.fn().mockResolvedValue({ mode: 'tts', model: 'mimo-v2.5-tts', displayName: 'MiMo', price: 3, capabilities: { voices: ['mimo_default'], outputFormats: ['wav'] } }) };
    const generationRepo: any = { save: jest.fn().mockResolvedValue({ id: 8 }), update: jest.fn().mockResolvedValue({ affected: 1 }) };
    const config: any = { getConfigs: jest.fn(async (keys: string[]) => keys.length === 1 ? 'mjDraw' : ({ mimoApiKey: 'secret', mimoApiBaseUrl: '' })) };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    (axios.post as jest.Mock).mockRejectedValue({ response: { status: 400, data: { error: { message: 'bad audio request' } } } });
    const settlement: any = { charge: jest.fn().mockResolvedValue(1), refundFailed: jest.fn() };
    const service = new AudioModelService(modelRepo, generationRepo, config, {} as any, balance, undefined, settlement);

    await expect(service.generate({ user: { id: 4 } } as any, { model: 'mimo-v2.5-tts', text: 'test', voice: 'mimo_default', format: 'wav' })).rejects.toThrow('bad audio request');
    expect(generationRepo.update).toHaveBeenCalledWith({ id: 8, status: 1 }, expect.objectContaining({ status: 3, errorMessage: 'bad audio request' }));
    expect(settlement.refundFailed).toHaveBeenCalledWith(8);
    expect(balance.refundByRelatedId).not.toHaveBeenCalled();
  });

  it('uses the user Modelsell credential without reading or validating the platform MiMo config', async () => {
    const modelRepo: any = { findOne: jest.fn().mockResolvedValue({ mode: 'tts', model: 'mimo-v2.5-tts', displayName: 'MiMo', price: 8, capabilities: { voices: ['mimo_default'], outputFormats: ['mp3'] } }) };
    const generationRepo: any = { save: jest.fn().mockResolvedValue({ id: 19 }), update: jest.fn().mockResolvedValue({ affected: 1 }), findOne: jest.fn().mockResolvedValue({ id: 19, status: 2 }) };
    const config: any = { getConfigs: jest.fn(async (keys: string[]) => keys.length === 1 ? 'mjDraw' : (() => { throw new Error('platform config must not be read'); })()) };
    const upload: any = { uploadBufferByConfiguredStorage: jest.fn().mockResolvedValue({ url: 'https://cdn.example/modelsell.mp3' }) };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    (axios.post as jest.Mock).mockResolvedValue({ data: { choices: [{ message: { audio: { data: Buffer.from('mp3').toString('base64') } } }] } });
    const service = new AudioModelService(modelRepo, generationRepo, config, upload, balance, undefined, settlement);

    await service.generate({ user: { id: 15 }, modelsellCredential: { baseUrl: 'https://www.modelsell.com', apiKey: 'sk-user' } } as any, { model: 'mimo-v2.5-tts', text: '你好', voice: 'mimo_default', format: 'mp3' });

    expect(axios.post).toHaveBeenCalledWith('https://www.modelsell.com/v1/chat/completions', expect.objectContaining({ model: 'mimo-v2.5-tts' }), expect.objectContaining({ headers: { Authorization: 'Bearer sk-user', 'Content-Type': 'application/json' } }));
    expect(config.getConfigs).not.toHaveBeenCalled();
    expect(balance.validateBalanceForUser).not.toHaveBeenCalled();
    expect(balance.deductFromBalance).not.toHaveBeenCalled();
  });

  it('uses the official MiMo ASR contract and persists the recognized text', async () => {
    const modelRepo: any = { findOne: jest.fn().mockResolvedValue({ mode: 'asr', model: 'mimo-v2.5-asr', displayName: 'MiMo V2.5 ASR', price: 2, capabilities: { languages: ['auto', 'zh', 'en'], inputFormats: ['mp3', 'wav'] } }) };
    const generationRepo: any = {
      save: jest.fn().mockResolvedValue({ id: 31 }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      findOne: jest.fn().mockResolvedValue({ id: 31, mode: 'asr', status: 2, text: '你好，世界。' }),
    };
    const config: any = { getConfigs: jest.fn(async (keys: string[]) => keys.length === 1 ? 'mjDraw' : ({ mimoApiKey: 'asr-secret', mimoApiBaseUrl: 'https://api.xiaomimimo.com' })) };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    const audioData = `data:audio/mpeg;base64,${Buffer.from('mp3-bytes').toString('base64')}`;
    (axios.post as jest.Mock).mockResolvedValue({
      data: {
        id: 'asr-chat-id',
        choices: [{ message: { content: '你好，世界。' } }],
        usage: { prompt_tokens_details: { audio_tokens: 12 }, seconds: 1.25 },
      },
    });
    const service = new AudioModelService(modelRepo, generationRepo, config, {} as any, balance, undefined, settlement);

    await service.transcribe({ user: { id: 21 } } as any, { model: 'mimo-v2.5-asr', audioData, language: 'zh' });

    expect(axios.post).toHaveBeenCalledWith('https://api.xiaomimimo.com/v1/chat/completions', {
      model: 'mimo-v2.5-asr',
      messages: [{ role: 'user', content: [{ type: 'input_audio', input_audio: { data: audioData, format: 'mp3' } }] }],
      asr_options: { language: 'zh' },
      stream: false,
    }, expect.objectContaining({ headers: { 'api-key': 'asr-secret', 'Content-Type': 'application/json' } }));
    expect(generationRepo.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 21, mode: 'asr', model: 'mimo-v2.5-asr', voice: 'zh', format: 'mp3' }));
    expect(generationRepo.update).toHaveBeenCalledWith({ id: 31, status: 1 }, expect.objectContaining({ text: '你好，世界。', upstreamId: 'asr-chat-id', status: 2, usage: { prompt_tokens_details: { audio_tokens: 12 }, seconds: 1.25 } }));
    expect(settlement.charge).toHaveBeenCalledWith(31);
    expect(balance.deductFromBalance).not.toHaveBeenCalled();
  });

  it('uses Modelsell directly for ASR without checking platform config or balance', async () => {
    const modelRepo: any = { findOne: jest.fn().mockResolvedValue({ mode: 'asr', model: 'mimo-v2.5-asr', displayName: 'MiMo ASR', price: 9, capabilities: { languages: ['auto', 'zh', 'en'], inputFormats: ['wav'] } }) };
    const generationRepo: any = { save: jest.fn().mockResolvedValue({ id: 42 }), update: jest.fn().mockResolvedValue({ affected: 1 }), findOne: jest.fn().mockResolvedValue({ id: 42, status: 2, text: 'Modelsell result' }) };
    const config: any = { getConfigs: jest.fn(() => { throw new Error('platform config must not be read'); }) };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    const audioData = `data:audio/wav;base64,${Buffer.from('wav-bytes').toString('base64')}`;
    (axios.post as jest.Mock).mockResolvedValue({ data: { choices: [{ message: { content: 'Modelsell result' } }] } });
    const service = new AudioModelService(modelRepo, generationRepo, config, {} as any, balance, undefined, settlement);

    await service.transcribe({ user: { id: 22 }, modelsellCredential: { baseUrl: 'https://www.modelsell.com/', apiKey: 'sk-asr-user' } } as any, { model: 'mimo-v2.5-asr', audioData, language: 'auto' });

    expect(axios.post).toHaveBeenCalledWith('https://www.modelsell.com/v1/chat/completions', expect.objectContaining({ model: 'mimo-v2.5-asr', asr_options: { language: 'auto' } }), expect.objectContaining({ headers: { Authorization: 'Bearer sk-asr-user', 'Content-Type': 'application/json' } }));
    expect(config.getConfigs).not.toHaveBeenCalled();
    expect(balance.validateBalanceForUser).not.toHaveBeenCalled();
    expect(balance.deductFromBalance).not.toHaveBeenCalled();
  });

  it('rejects malformed ASR base64 before creating a generation', async () => {
    const modelRepo: any = { findOne: jest.fn().mockResolvedValue({ mode: 'asr', model: 'mimo-v2.5-asr', displayName: 'MiMo ASR', price: 0, capabilities: {} }) };
    const generationRepo: any = { save: jest.fn(), update: jest.fn().mockResolvedValue({ affected: 1 }) };
    const config: any = { getConfigs: jest.fn() };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    const service = new AudioModelService(modelRepo, generationRepo, config, {} as any, balance, undefined, settlement);

    await expect(service.transcribe({ user: { id: 22 } } as any, { model: 'mimo-v2.5-asr', audioData: 'data:audio/mpeg;base64,AAAAA', language: 'auto' })).rejects.toThrow('编码无效');

    expect(generationRepo.save).not.toHaveBeenCalled();
    expect(config.getConfigs).not.toHaveBeenCalled();
    expect(balance.validateBalanceForUser).not.toHaveBeenCalled();
  });

  it('refunds a charged ASR generation when MiMo recognition fails', async () => {
    const modelRepo: any = { findOne: jest.fn().mockResolvedValue({ mode: 'asr', model: 'mimo-v2.5-asr', displayName: 'MiMo ASR', price: 4, capabilities: { languages: ['auto', 'zh', 'en'], inputFormats: ['mp3'] } }) };
    const generationRepo: any = { save: jest.fn().mockResolvedValue({ id: 51 }), update: jest.fn().mockResolvedValue({ affected: 1 }) };
    const config: any = { getConfigs: jest.fn(async (keys: string[]) => keys.length === 1 ? 'mjDraw' : ({ mimoApiKey: 'secret', mimoApiBaseUrl: '' })) };
    const balance: any = { validateBalanceForUser: jest.fn(), deductFromBalance: jest.fn(), refundByRelatedId: jest.fn() };
    const audioData = `data:audio/mpeg;base64,${Buffer.from('mp3').toString('base64')}`;
    (axios.post as jest.Mock).mockRejectedValue({ response: { status: 422, data: { error: { message: 'invalid speech input' } } } });
    const settlement: any = { charge: jest.fn().mockResolvedValue(1), refundFailed: jest.fn() };
    const service = new AudioModelService(modelRepo, generationRepo, config, {} as any, balance, undefined, settlement);

    await expect(service.transcribe({ user: { id: 23 } } as any, { model: 'mimo-v2.5-asr', audioData, language: 'en' })).rejects.toThrow('invalid speech input');

    expect(generationRepo.update).toHaveBeenCalledWith({ id: 51, status: 1 }, expect.objectContaining({ status: 3, errorMessage: 'invalid speech input' }));
    expect(settlement.refundFailed).toHaveBeenCalledWith(51);
    expect(balance.refundByRelatedId).not.toHaveBeenCalled();
  });
});
