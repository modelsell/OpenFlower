import { AUDIO_MODEL_CATALOG, getAudioModelDescriptor, SUNO_AUDIO_OPERATIONS } from './audioModelCatalog';

describe('Modelsell audio protocol catalog', () => {
  it('covers 45 exact speech/audio service models and keeps the six Suno operations separate', () => {
    expect(new Set(AUDIO_MODEL_CATALOG.map(row => row.model)).size).toBe(45);
    expect(new Set(AUDIO_MODEL_CATALOG.map(row => `${row.mode}:${row.model}`)).size).toBe(AUDIO_MODEL_CATALOG.length);
    expect(SUNO_AUDIO_OPERATIONS).toHaveLength(6);
    expect(AUDIO_MODEL_CATALOG.every(row => !row.model.startsWith('suno_') && !row.model.startsWith('`'))).toBe(true);
  });

  it('uses official MiMo clone/design models without claiming reusable voice IDs', () => {
    const clone = getAudioModelDescriptor('mimo-v2.5-tts-voiceclone', 'voice_clone');
    expect(clone).toMatchObject({ protocol: 'mimo_chat_tts', capabilities: { endpoint: '/v1/chat/completions', voiceLifecycle: 'generation', inputFormats: ['mp3', 'wav'] } });
    expect(clone.capabilities.controls).toContain('audioData');
    expect(getAudioModelDescriptor('mimo-v2.5-tts-voicedesign', 'voice_design').capabilities.controls).toContain('optimizeTextPreview');
    expect(getAudioModelDescriptor('mimo-v2.5-asr').protocol).toBe('mimo_chat_asr');
  });

  it('declares the official MiMo reference data URI and encoded size limit without inventing duration restrictions', () => {
    const clone = getAudioModelDescriptor('mimo-v2.5-tts-voiceclone', 'voice_clone');
    expect(clone.capabilities).toMatchObject({ inputFormats: ['mp3', 'wav'], maxUploadMB: 7.5, maxEncodedAudioMB: 10, providerEncoding: 'dataUri' });
    expect(clone.capabilities.minReferenceDuration).toBeUndefined();
    expect(clone.capabilities.maxReferenceDuration).toBeUndefined();
    expect(Math.ceil(clone.capabilities.maxUploadMB * 1024 * 1024 / 3) * 4).toBe(clone.capabilities.maxEncodedAudioMB * 1024 * 1024);
  });

  it('distinguishes fixed HTTP WAV, custom voices, and real WebSocket synthesis', () => {
    const basic = getAudioModelDescriptor('qwen3-tts-flash');
    expect(basic.capabilities.outputFormats).toEqual(['wav']);
    expect(basic.capabilities.languages).toEqual(expect.arrayContaining(['Japanese', 'German', 'Russian']));
    expect(getAudioModelDescriptor('qwen3-tts-flash-realtime').capabilities.languages).toContain('Korean');
    expect(basic.capabilities.controls).not.toContain('speed');
    expect(basic.capabilities.controls).not.toContain('instruction');
    expect(getAudioModelDescriptor('qwen3-tts-instruct-flash').capabilities.controls).toEqual(expect.arrayContaining(['instruction', 'optimizeInstructions']));
    expect(getAudioModelDescriptor('qwen3-tts-vc-2026-01-22').capabilities).toMatchObject({ requireCustomVoice: true, voices: [], customVoiceService: 'qwen-voice-enrollment' });
    expect(getAudioModelDescriptor('qwen3-tts-flash-realtime').capabilities).toMatchObject({ transport: 'websocket', endpoint: '/api-ws/v1/realtime' });
    expect(getAudioModelDescriptor('cosyvoice-v1').capabilities).toMatchObject({ transport: 'websocket', endpoint: '/api-ws/v1/inference', standardSpeechEndpoint: '/v1/audio/speech' });
  });

  it('exposes provider options with exact paths and preserves meaningful zero/false defaults', () => {
    expect(getAudioModelDescriptor('cosyvoice-v3-flash').capabilities.options.seed).toMatchObject({ wirePath: 'input.seed', default: 0 });
    const minimax = getAudioModelDescriptor('MiniMax/speech-2.8-hd', 'tts');
    expect(minimax.capabilities.options.pitch).toMatchObject({ wirePath: 'input.voice_setting.pitch', default: 0, min: -12, max: 12 });
    expect(minimax.capabilities.options.subtitles).toMatchObject({ wirePath: 'input.subtitle_enable', default: false });
    expect(getAudioModelDescriptor('MiniMax/speech-2.8-hd', 'voice_clone').capabilities).toMatchObject({ endpoint: '/api/v1/services/aigc/multimodal-generation/generation', voiceLifecycle: 'persistent', maxUploadMB: 20 });
  });

  it('constrains CosyVoice encoding, transport rates and bitrate to documented combinations', () => {
    const caps = getAudioModelDescriptor('cosyvoice-v3-flash').capabilities;
    expect(caps.formatSampleRates.opus).toEqual([8000, 12000, 16000, 24000, 48000]);
    expect(caps.transportSampleRates.http).toContain(12000);
    expect(caps.transportSampleRates.websocket).toEqual([8000, 16000, 22050, 24000, 44100, 48000]);
    const compatibleOpusWs = caps.formatSampleRates.opus.filter(rate => caps.transportSampleRates.websocket.includes(rate));
    expect(compatibleOpusWs).toEqual([8000, 16000, 24000, 48000]);
    expect(caps.bitRateFormats).toEqual({ http: ['opus'], websocket: ['mp3', 'opus'] });
    expect(caps.options.bitRate).toMatchObject({ wirePath: 'input.bit_rate', min: 6, max: 510, default: 32 });
    expect(caps.controls).toContain('bitRate');
    const v1 = getAudioModelDescriptor('cosyvoice-v1').capabilities;
    expect(v1.sampleRates).not.toContain(12000);
    expect(v1.controls).not.toContain('bitRate');
    expect(v1.options.bitRate).toBeUndefined();
    expect(getAudioModelDescriptor('qwen-audio-3.0-tts-plus').capabilities.options.bitRate).toBeUndefined();
  });

  it('does not enable undocumented or unbound models from the current public directory', () => {
    const unbound = AUDIO_MODEL_CATALOG.filter(row => row.capabilities.availability !== 'available');
    expect(new Set(unbound.map(row => row.model)).size).toBe(13);
    expect(unbound.every(row => !row.enabled && row.disabledReason.length > 0)).toBe(true);
    expect(getAudioModelDescriptor('qwen3-omni-flash-realtime')).toMatchObject({ mode: 'audio_chat', enabled: false, capabilities: { availability: 'protocol_unavailable' } });
  });
});
