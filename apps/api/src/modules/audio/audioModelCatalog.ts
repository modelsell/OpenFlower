/** Modelsell audio wire contracts checked against its documentation and public pricing on 2026-10-07. */
export type AudioCatalogMode = 'tts' | 'asr' | 'voice_clone' | 'voice_design' | 'audio_chat';
export type AudioProtocol =
  | 'mimo_chat_tts' | 'mimo_chat_asr' | 'dashscope_synthesizer'
  | 'dashscope_qwen_http' | 'dashscope_minimax' | 'dashscope_inference_ws'
  | 'dashscope_tts_realtime' | 'dashscope_voice_customization' | 'dashscope_omni_realtime';

export interface AudioFieldOption {
  type: 'string' | 'number' | 'boolean' | 'json';
  label: string;
  wirePath?: string;
  default?: string | number | boolean;
  values?: Array<string | number>;
  min?: number;
  max?: number;
  required?: boolean;
  description?: string;
}

export interface AudioCapabilities {
  protocol: AudioProtocol;
  transport: 'http' | 'websocket';
  endpoint: string;
  docsUrl: string;
  voices: string[];
  defaultVoice?: string;
  voiceSource: 'system' | 'custom' | 'reference' | 'none';
  requireCustomVoice: boolean;
  inputFormats: string[];
  outputFormats: string[];
  defaultFormat?: string;
  sampleRates: number[];
  formatSampleRates?: Record<string, number[]>;
  transportSampleRates?: Partial<Record<'http' | 'websocket', number[]>>;
  bitRateFormats?: Partial<Record<'http' | 'websocket', string[]>>;
  defaultSampleRate?: number;
  languages: string[];
  maxTextLength?: number;
  textLimitUnit?: 'characters' | 'tokens';
  maxUploadMB?: number;
  maxEncodedAudioMB?: number;
  providerEncoding?: 'dataUri';
  minReferenceDuration?: number;
  maxReferenceDuration?: number;
  supportsInstruction: boolean;
  supportsReferenceAudio: boolean;
  supportsAsync?: boolean;
  streamModes: string[];
  controls: string[];
  targetModels: string[];
  voiceManagement: string[];
  voiceLifecycle: 'generation' | 'persistent' | 'system' | 'none';
  options: Record<string, AudioFieldOption>;
  availability: 'available' | 'not_listed' | 'protocol_unavailable';
  [key: string]: any;
}

export interface AudioModelDescriptor {
  model: string;
  mode: AudioCatalogMode;
  displayName: string;
  provider: string;
  protocol: AudioProtocol;
  description: string;
  icon: string;
  enabled: boolean;
  disabledReason: string;
  capabilities: AudioCapabilities;
}

const docs = (page: string) => `https://modelsell.cc/zh/docs/api-reference/${page}`;
const synthEndpoint = '/api/v1/services/audio/tts/SpeechSynthesizer';
const multigenEndpoint = '/api/v1/services/aigc/multimodal-generation/generation';
const customizeEndpoint = '/api/v1/services/audio/tts/customization';
const realtimeEndpoint = '/api-ws/v1/realtime';
const missingPublicModels = new Set([
  'qwen3-tts-instruct-flash-2026-01-26',
  'qwen-tts', 'qwen-tts-latest', 'qwen-tts-2025-05-22', 'qwen-tts-2025-04-10',
  'qwen-tts-realtime', 'qwen-tts-realtime-latest', 'qwen-tts-realtime-2025-07-15',
  'voice-enrollment', 'qwen-voice-enrollment', 'qwen-voice-design',
]);

const qwenAudioModels = ['qwen-audio-3.0-tts-plus', 'qwen-audio-3.1-tts-flash', 'qwen-audio-3.0-tts-flash'];
const cosyModels = ['cosyvoice-v3.5-plus', 'cosyvoice-v3.5-flash', 'cosyvoice-v3-plus', 'cosyvoice-v3-flash', 'cosyvoice-v2', 'cosyvoice-v1'];
const qwenHttpModels = [
  'qwen3-tts-flash', 'qwen3-tts-flash-2025-11-27', 'qwen3-tts-flash-2025-09-18',
  'qwen3-tts-instruct-flash', 'qwen3-tts-instruct-flash-2026-01-26',
  'qwen3-tts-vc-2026-01-22', 'qwen3-tts-vd-2026-01-26',
  'qwen-tts', 'qwen-tts-latest', 'qwen-tts-2025-05-22', 'qwen-tts-2025-04-10',
];
const qwenRealtimeModels = [
  'qwen3-tts-flash-realtime', 'qwen3-tts-flash-realtime-2025-11-27', 'qwen3-tts-flash-realtime-2025-09-18',
  'qwen3-tts-instruct-flash-realtime', 'qwen3-tts-instruct-flash-realtime-2026-01-22',
  'qwen3-tts-vc-realtime-2026-01-15', 'qwen3-tts-vc-realtime-2025-11-27',
  'qwen3-tts-vd-realtime-2026-01-15', 'qwen3-tts-vd-realtime-2025-12-16',
  'qwen-tts-realtime', 'qwen-tts-realtime-latest', 'qwen-tts-realtime-2025-07-15',
];
const minimaxModels = ['MiniMax/speech-2.8-hd', 'MiniMax/speech-02-hd', 'MiniMax/speech-2.8-turbo', 'MiniMax/speech-02-turbo'];
const qwenVcTargets = [...qwenHttpModels, ...qwenRealtimeModels].filter(model => model.includes('-vc-'));
const qwenVdTargets = [...qwenHttpModels, ...qwenRealtimeModels].filter(model => model.includes('-vd-'));
const languageHints = ['zh', 'en', 'fr', 'de', 'ja', 'ko', 'ru', 'pt', 'th', 'id', 'vi', 'es', 'it', 'ms', 'fil', 'ar'];
const qwenLanguages = ['Auto', 'Chinese', 'English', 'German', 'Italian', 'Portuguese', 'Spanish', 'Japanese', 'Korean', 'French', 'Russian'];
const synthRates = [8000, 12000, 16000, 22050, 24000, 44100, 48000];
const inferenceRates = [8000, 16000, 22050, 24000, 44100, 48000];
const opusRates = [8000, 12000, 16000, 24000, 48000];
const numberOption = (label: string, wirePath: string, min?: number, max?: number, value?: number): AudioFieldOption => ({ type: 'number', label, wirePath, min, max, ...(value === undefined ? {} : { default: value }) });
const booleanOption = (label: string, wirePath: string): AudioFieldOption => ({ type: 'boolean', label, wirePath, default: false });
const stringOption = (label: string, wirePath: string, required = false): AudioFieldOption => ({ type: 'string', label, wirePath, required });
const jsonOption = (label: string, wirePath: string): AudioFieldOption => ({ type: 'json', label, wirePath });

function descriptor(model: string, mode: AudioCatalogMode, provider: string, protocol: AudioProtocol, description: string, patch: Partial<AudioCapabilities>): AudioModelDescriptor {
  const unavailable = protocol === 'dashscope_omni_realtime';
  const missing = missingPublicModels.has(model);
  const capabilities: AudioCapabilities = {
    protocol, transport: 'http', endpoint: '', docsUrl: '', voices: [], voiceSource: 'none', requireCustomVoice: false,
    inputFormats: [], outputFormats: [], sampleRates: [], languages: [], supportsInstruction: false,
    supportsReferenceAudio: false, streamModes: [], controls: [], targetModels: [], voiceManagement: [], voiceLifecycle: 'none', options: {},
    ...patch,
    availability: unavailable ? 'protocol_unavailable' : missing ? 'not_listed' : 'available',
  };
  return {
    model, mode, displayName: model, provider, protocol, description,
    icon: provider === 'Xiaomi MiMo' ? 'XiaomiMiMo.Avatar' : provider === 'MiniMax' ? 'Minimax.Color' : 'Bailian.Color',
    enabled: !unavailable && !missing,
    disabledReason: unavailable
      ? '当前 Modelsell 原生 Omni 实时协议未适配，公开目录仅标注普通聊天入口；需配置兼容实时渠道后启用。'
      : missing ? '当前 Modelsell 公开可用目录未开放此精确模型 ID；请确认账号分组和渠道支持后启用。' : '',
    capabilities,
  };
}

const mimoFormats = ['wav', 'mp3', 'pcm', 'pcm16'];
const mimoCommon: Partial<AudioCapabilities> = {
  endpoint: '/v1/chat/completions', docsUrl: docs('mimo/speech-synthesis'), outputFormats: mimoFormats,
  defaultFormat: 'wav', supportsInstruction: true, streamModes: ['none', 'sse'], voiceLifecycle: 'generation',
};
const mimoModels: AudioModelDescriptor[] = [
  descriptor('mimo-v2.5-tts', 'tts', 'Xiaomi MiMo', 'mimo_chat_tts', '预置音色朗读；风格放在 user 消息，朗读文本放在 assistant 消息。', {
    ...mimoCommon, voices: ['mimo_default', '冰糖', '茉莉', '苏打', '白桦', 'Mia', 'Chloe', 'Milo', 'Dean'], defaultVoice: 'mimo_default', voiceSource: 'system', voiceLifecycle: 'system', controls: ['text', 'voice', 'format', 'instruction'],
  }),
  descriptor('mimo-v2.5-tts-voiceclone', 'voice_clone', 'Xiaomi MiMo', 'mimo_chat_tts', '参考 MP3/WAV（文件最多约 7.5MiB，Base64 编码后上限 10MiB）用于本次合成；不会创建可复用的供应商音色 ID。', {
    ...mimoCommon, voiceSource: 'reference', inputFormats: ['mp3', 'wav'], maxUploadMB: 7.5, maxEncodedAudioMB: 10, providerEncoding: 'dataUri', supportsReferenceAudio: true, controls: ['text', 'audioData', 'format', 'instruction'],
  }),
  descriptor('mimo-v2.5-tts-voicedesign', 'voice_design', 'Xiaomi MiMo', 'mimo_chat_tts', '文字描述音色并直接生成试听；支持优化播报文本，不创建供应商音色 ID。', {
    ...mimoCommon, controls: ['text', 'voicePrompt', 'format', 'optimizeTextPreview'], options: { optimizeTextPreview: booleanOption('优化播报文本', 'audio.optimize_text_preview') },
  }),
  descriptor('mimo-v2.5-asr', 'asr', 'Xiaomi MiMo', 'mimo_chat_asr', '单条 MP3/WAV 语音转写，支持中文、英文或自动识别。', {
    endpoint: '/v1/chat/completions', docsUrl: docs('mimo/speech-recognition'), inputFormats: ['mp3', 'wav'], languages: ['auto', 'zh', 'en'], streamModes: ['none', 'sse'], controls: ['audioData', 'language'],
  }),
];

const synthesizers = [...qwenAudioModels, ...cosyModels].map(model => {
  const v1 = model === 'cosyvoice-v1';
  const cosy = model.startsWith('cosyvoice-');
  const custom = model.includes('v3.5') || model === 'cosyvoice-v2' || model === 'qwen-audio-3.0-tts-plus';
  const voice = model === 'qwen-audio-3.1-tts-flash' ? 'longanhuan_v3.1'
    : model === 'qwen-audio-3.0-tts-flash' ? 'longanhuan_v3.6'
    : v1 ? 'longxiaochun' : model.startsWith('cosyvoice-v3-') ? 'longanyang' : '';
  const controls = v1 ? ['text', 'voice', 'format', 'sampleRate', 'speed', 'volume', 'pitch']
    : ['text', 'voice', 'format', 'sampleRate', 'speed', 'volume', 'pitch', 'language', 'instruction', 'ssml', 'wordTimestamps', 'seed'];
  if (!v1 && model !== 'cosyvoice-v2') controls.push('hotFix');
  if (cosy && !v1) controls.push('bitRate');
  if (!v1 && (model.startsWith('qwen-audio-') || ['cosyvoice-v3-plus', 'cosyvoice-v3-flash', 'cosyvoice-v2'].includes(model))) controls.push('watermark');
  return descriptor(model, 'tts', 'Alibaba', v1 ? 'dashscope_inference_ws' : 'dashscope_synthesizer', '系统或模型专属音色合成，支持原生流式合成；音色须与目标模型匹配。', {
    transport: v1 ? 'websocket' : 'http', endpoint: v1 ? '/api-ws/v1/inference' : synthEndpoint, standardSpeechEndpoint: '/v1/audio/speech', nativeWebsocketEndpoint: '/api-ws/v1/inference', docsUrl: docs('audio/qwen-audio-cosyvoice'),
    voices: voice ? [voice] : [], ...(voice ? { defaultVoice: voice } : {}), voiceSource: custom ? 'custom' : 'system', requireCustomVoice: custom,
    customVoiceService: v1 ? undefined : 'voice-enrollment', voiceLifecycle: custom ? 'persistent' : 'system', outputFormats: v1 ? ['mp3', 'wav', 'pcm'] : ['mp3', 'wav', 'pcm', 'opus'], defaultFormat: 'mp3',
    sampleRates: v1 ? inferenceRates : synthRates, defaultSampleRate: 24000, languages: v1 ? [] : languageHints,
    ...(cosy ? {
      transportSampleRates: { ...(v1 ? {} : { http: synthRates }), websocket: inferenceRates },
      ...(v1 ? {} : { formatSampleRates: { opus: opusRates }, bitRateFormats: { http: ['opus'], websocket: ['mp3', 'opus'] } }),
    } : {}),
    supportsInstruction: !v1, streamModes: v1 ? ['none', 'websocket'] : ['none', 'sse', 'websocket'], controls,
    options: {
      speed: numberOption('语速', 'input.rate', 0.5, 2, 1), volume: numberOption('音量', 'input.volume', 0, 100, 50), pitch: numberOption('音调', 'input.pitch', 0.5, 2, 1),
      ...(cosy && !v1 ? { bitRate: { ...numberOption('音频码率（kbps）', 'input.bit_rate', 6, 510, 32), description: 'HTTP 仅 OPUS；原生 WebSocket 支持 MP3 和 OPUS。' } } : {}),
      ...(v1 ? {} : { ssml: booleanOption('SSML 文本', 'input.enable_ssml'), wordTimestamps: { ...booleanOption('字时间戳', 'input.word_timestamp_enabled'), description: '仅流式且音色支持时生效。' }, seed: numberOption('随机种子', 'input.seed', 0, 65535, 0) }),
      ...(controls.includes('hotFix') ? { hotFix: jsonOption('发音和文本替换词表', 'input.hot_fix') } : {}),
      ...(controls.includes('watermark') ? { watermark: booleanOption('音频隐性标识', 'input.enable_aigc_tag') } : {}),
    },
  });
});

const qwenHttp = qwenHttpModels.map(model => {
  const custom = model.includes('-vc-') || model.includes('-vd-');
  const instruct = model.includes('-instruct-');
  const legacy = model.startsWith('qwen-tts');
  return descriptor(model, 'tts', 'Alibaba', 'dashscope_qwen_http', 'HTTP 合成返回 WAV，流式返回 PCM；VC/VD 使用绑定该模型的专属音色。', {
    endpoint: multigenEndpoint, docsUrl: docs('audio/qwen-tts'), voices: custom ? [] : ['Cherry'], ...(custom ? {} : { defaultVoice: 'Cherry' }),
    voiceSource: custom ? 'custom' : 'system', requireCustomVoice: custom, voiceLifecycle: custom ? 'persistent' : 'system',
    ...(custom ? { customVoiceService: model.includes('-vc-') ? 'qwen-voice-enrollment' : 'qwen-voice-design' } : {}),
    outputFormats: ['wav'], defaultFormat: 'wav', languages: qwenLanguages, maxTextLength: legacy ? 512 : 600, textLimitUnit: legacy ? 'tokens' : 'characters',
    supportsInstruction: instruct, streamModes: ['none', 'sse'], controls: ['text', 'voice', 'language', ...(instruct ? ['instruction', 'optimizeInstructions'] : [])],
    options: instruct ? { optimizeInstructions: booleanOption('优化风格指令', 'input.optimize_instructions') } : {},
  });
});

const qwenRealtime = qwenRealtimeModels.map(model => {
  const custom = model.includes('-vc-') || model.includes('-vd-');
  const instruct = model.includes('-instruct-');
  const legacy = model.startsWith('qwen-tts');
  return descriptor(model, 'tts', 'Alibaba', 'dashscope_tts_realtime', 'WebSocket 文本缓冲合成，服务端读取完成事件并保存音频。', {
    transport: 'websocket', endpoint: realtimeEndpoint, docsUrl: docs('audio/qwen-tts-realtime'), realtimeKind: 'tts',
    voices: custom ? [] : ['Cherry'], ...(custom ? {} : { defaultVoice: 'Cherry' }), voiceSource: custom ? 'custom' : 'system', requireCustomVoice: custom,
    voiceLifecycle: custom ? 'persistent' : 'system', ...(custom ? { customVoiceService: model.includes('-vc-') ? 'qwen-voice-enrollment' : 'qwen-voice-design' } : {}),
    outputFormats: legacy ? ['pcm'] : ['pcm', 'wav', 'mp3', 'opus'], defaultFormat: 'pcm', sampleRates: legacy ? [24000] : [8000, 16000, 24000, 48000], defaultSampleRate: 24000,
    languages: qwenLanguages, supportsInstruction: instruct, streamModes: ['websocket'],
    controls: ['text', 'voice', 'format', 'sampleRate', 'language', ...(legacy ? [] : ['speed', 'volume', 'pitch']), ...(instruct ? ['instruction', 'optimizeInstructions'] : [])],
    options: {
      ...(legacy ? {} : { speed: numberOption('语速', 'session.speech_rate', 0.5, 2, 1), volume: numberOption('音量', 'session.volume', 0, 100, 50), pitch: numberOption('音调', 'session.pitch_rate', 0.5, 2, 1) }),
      ...(instruct ? { optimizeInstructions: booleanOption('优化风格指令', 'session.optimize_instructions') } : {}),
    },
  });
});

const minimax = minimaxModels.flatMap(model => [
  descriptor(model, 'tts', 'MiniMax', 'dashscope_minimax', '语音合成支持情感、字幕与声音效果，原生 hex 音频需解码。', {
    endpoint: multigenEndpoint, docsUrl: docs('audio/minimax-tts'), voices: ['female-shaonv'], defaultVoice: 'female-shaonv', voiceSource: 'system', voiceLifecycle: 'system',
    outputFormats: ['mp3', 'wav', 'pcm', 'flac'], defaultFormat: 'mp3', sampleRates: [8000, 16000, 22050, 24000, 32000, 44100], defaultSampleRate: 24000,
    maxTextLength: 9999, textLimitUnit: 'characters', streamModes: ['none', 'sse'], controls: ['text', 'voice', 'format', 'sampleRate', 'speed', 'volume', 'pitch', 'emotion', 'language', 'subtitles', 'watermark', 'pronunciationDict', 'voiceModify', 'timbreWeights', 'latexRead', 'textNormalization'],
    options: {
      speed: numberOption('语速', 'input.voice_setting.speed', 0.5, 2, 1), volume: numberOption('音量', 'input.voice_setting.vol', 0.01, 10, 1), pitch: numberOption('音高', 'input.voice_setting.pitch', -12, 12, 0),
      emotion: { ...stringOption('情感', 'input.voice_setting.emotion'), values: ['happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised', 'calm', ...(model.includes('speech-02-') ? ['whisper'] : [])] }, language: stringOption('语言增强', 'input.language_boost'), subtitles: booleanOption('生成字幕', 'input.subtitle_enable'), watermark: booleanOption('音频隐性标识', 'input.aigc_watermark'),
      pronunciationDict: jsonOption('发音词典', 'input.pronunciation_dict'), voiceModify: jsonOption('声音效果', 'input.voice_modify'), timbreWeights: jsonOption('音色混合', 'input.timbre_weights'), latexRead: booleanOption('朗读公式', 'input.latex_read'), textNormalization: booleanOption('文本规范化', 'input.text_normalization'),
    },
  }),
  descriptor(model, 'voice_clone', 'MiniMax', 'dashscope_minimax', '从公网参考音频创建可复用音色并合成试听；此入口没有供应商音色查询或删除。', {
    endpoint: multigenEndpoint, docsUrl: docs('audio/minimax-tts'), voiceSource: 'reference', voiceLifecycle: 'persistent', supportsReferenceAudio: true,
    inputFormats: ['mp3', 'm4a', 'wav'], maxUploadMB: 20, minReferenceDuration: 10, maxReferenceDuration: 300, maxTextLength: 1000, textLimitUnit: 'characters',
    targetModels: [model], outputFormats: ['mp3'], controls: ['audioUrl', 'name', 'previewText', 'noiseReduction', 'volumeNormalization', 'clonePrompt', 'language', 'watermark'],
    options: { name: { ...stringOption('新音色 ID', 'input.voice_id', true), min: 8, max: 256, description: '英文字母开头，字母、数字、横线或下划线；末位不为横线或下划线。' }, noiseReduction: booleanOption('降噪', 'input.need_noise_reduction'), volumeNormalization: booleanOption('音量归一化', 'input.need_volume_normalization'), clonePrompt: jsonOption('示例音频与转写', 'input.clone_prompt'), watermark: booleanOption('音频隐性标识', 'input.aigc_watermark') },
  }),
]);

const voiceServices: AudioModelDescriptor[] = [
  descriptor('voice-enrollment', 'voice_clone', 'Alibaba', 'dashscope_voice_customization', '创建模型专属复刻音色，支持列表、详情、更新和删除。', {
    endpoint: customizeEndpoint, docsUrl: docs('audio/voice-customization'), voiceSource: 'reference', voiceLifecycle: 'persistent', supportsReferenceAudio: true,
    targetModels: [...qwenAudioModels, ...cosyModels.filter(model => model !== 'cosyvoice-v1')], voiceManagement: ['list', 'query', 'update', 'delete'],
    controls: ['targetModel', 'audioUrl', 'name', 'language', 'preprocess', 'maxPromptAudioLength', 'volumeNormalization'],
    options: { name: { ...stringOption('音色名称前缀', 'input.prefix', true), max: 10, description: '仅英文字母或数字。' }, preprocess: booleanOption('预处理参考音频', 'input.enable_preprocess'), maxPromptAudioLength: numberOption('参考音频最大时长', 'input.max_prompt_audio_length', 3, 30, 10), volumeNormalization: { type: 'boolean', label: '音量归一化', wirePath: 'input.enable_volume_normalization', description: '供应商要求将布尔值转换为字符串。', default: false } },
  }),
  descriptor('voice-enrollment', 'voice_design', 'Alibaba', 'dashscope_voice_customization', '文字描述设计 CosyVoice v3/v3.5 或 Qwen-Audio 3.0 专属音色。', {
    endpoint: customizeEndpoint, docsUrl: docs('audio/voice-customization'), voiceLifecycle: 'persistent', targetModels: ['qwen-audio-3.0-tts-plus', 'qwen-audio-3.0-tts-flash', 'cosyvoice-v3.5-plus', 'cosyvoice-v3.5-flash', 'cosyvoice-v3-plus', 'cosyvoice-v3-flash'], voiceManagement: ['list', 'query', 'delete'],
    outputFormats: ['wav'], defaultFormat: 'wav', sampleRates: [24000], defaultSampleRate: 24000, controls: ['targetModel', 'name', 'voicePrompt', 'previewText', 'sampleRate', 'format'], options: { name: { ...stringOption('音色名称前缀', 'input.prefix', true), max: 10, description: '仅英文字母或数字。' } },
  }),
  descriptor('qwen-voice-enrollment', 'voice_clone', 'Alibaba', 'dashscope_voice_customization', 'Qwen VC 专属音色复刻，支持列表和删除；保留降级原因。', {
    endpoint: customizeEndpoint, docsUrl: docs('audio/voice-customization'), voiceSource: 'reference', voiceLifecycle: 'persistent', supportsReferenceAudio: true,
    inputFormats: ['wav', 'mp3', 'm4a'], targetModels: qwenVcTargets, voiceManagement: ['list', 'delete'], languages: ['zh', 'en', 'de', 'it', 'pt', 'es', 'ja', 'ko', 'fr', 'ru'],
    controls: ['targetModel', 'audioData', 'audioUrl', 'refText', 'name', 'language'], options: { name: { ...stringOption('音色名称', 'input.preferred_name', true), max: 16, description: '仅英文字母、数字或下划线。' } },
  }),
  descriptor('qwen-voice-design', 'voice_design', 'Alibaba', 'dashscope_voice_customization', 'Qwen VD 专属音色设计，返回可复用音色和试听，支持列表及删除。', {
    endpoint: customizeEndpoint, docsUrl: docs('audio/voice-customization'), voiceLifecycle: 'persistent', targetModels: qwenVdTargets, voiceManagement: ['list', 'delete'],
    outputFormats: ['wav'], defaultFormat: 'wav', sampleRates: [24000], defaultSampleRate: 24000,
    controls: ['targetModel', 'name', 'voicePrompt', 'previewText', 'sampleRate', 'format'], options: { name: { ...stringOption('音色名称', 'input.preferred_name', true), max: 16, description: '仅英文字母、数字或下划线。' } },
  }),
];

const omni = ['qwen3-omni-flash-realtime', 'qwen3.5-omni-flash-realtime'].map(model => descriptor(model, 'audio_chat', 'Alibaba', 'dashscope_omni_realtime', '实时音频对话需要原生兼容渠道；不能使用普通聊天或实时 TTS 事件替代。', {
  transport: 'websocket', endpoint: realtimeEndpoint, docsUrl: docs('audio/qwen-realtime'), realtimeKind: 'omni', controls: [], streamModes: ['websocket'],
}));

/** A model can support several operations, so uniqueness is the (mode, model) pair. */
export const AUDIO_MODEL_CATALOG: AudioModelDescriptor[] = [...mimoModels, ...synthesizers, ...qwenHttp, ...qwenRealtime, ...minimax, ...voiceServices, ...omni];

export function getAudioModelDescriptor(model: string, mode?: string): AudioModelDescriptor | undefined {
  return AUDIO_MODEL_CATALOG.find(row => row.model === model && (!mode || row.mode === mode));
}

function plainObject(value: any): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Add only absent metadata; preserve administrator choices including false, 0, arrays and null. */
export function fillMissingAudioCapabilities(defaults: Record<string, any>, existing: any): Record<string, any> {
  const current = plainObject(existing) ? existing : {};
  const merged = { ...current };
  for (const [key, value] of Object.entries(defaults)) {
    if (!Object.prototype.hasOwnProperty.call(current, key)) merged[key] = value;
    else if (plainObject(value) && plainObject(current[key])) merged[key] = fillMissingAudioCapabilities(value, current[key]);
  }
  return merged;
}

/** Suno identifiers are billed operations, not speech models. Their tools live in the music workspace. */
export const SUNO_AUDIO_OPERATIONS = [
  { model: 'suno_music', operation: 'music', label: '音乐生成与续写', path: '/suno/submit/music', method: 'POST', route: '/music', controls: ['prompt', 'custom_mode', 'make_instrumental', 'tags', 'title', 'negative_tags', 'continue_clip_id', 'continue_at', 'metadata.control_sliders'], version: 'chirp-hawk' },
  { model: 'suno_lyrics', operation: 'lyrics', label: '歌词生成', path: '/suno/submit/lyrics', method: 'POST', route: '/music', controls: ['prompt'] },
  { model: 'suno_wav', operation: 'wav', label: '导出 WAV', path: '/suno/act/wav/{clip_id}', method: 'GET', route: '/music', controls: ['clip_id'] },
  { model: 'suno_timing', operation: 'timing', label: '歌词时间线', path: '/suno/act/timing/{clip_id}', method: 'GET', route: '/music', controls: ['clip_id'] },
  { model: 'suno_stem', operation: 'stem', label: '音轨分离', path: '/suno/submit/music', method: 'POST', route: '/music', controls: ['continue_clip_id', 'stem_task'], task: 'gen_stem' },
  { model: 'suno_upload', operation: 'upload', label: '参考音频上传', route: '/music', controls: ['audioData'], endpointVerification: 'See current Suno gateway routes; this endpoint is not specified in the integration guide.' },
];
