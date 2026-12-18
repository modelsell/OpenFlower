import { describe, expect, it, vi } from 'vitest'
vi.mock('../src/api/modelDisplayConfig', () => ({ fetchModelDisplayConfig: vi.fn(), fetchAudioModels: vi.fn() }))
vi.mock('../src/utils/request', () => ({ post: vi.fn() }))
import { parseAgentPlan, buildAgentContext } from '../src/views/creativeChat/agent/protocol'
import { readChatStream } from '../src/views/creativeChat/agent/api'
import { prepareTool, readEvents } from '../src/views/creativeChat/agent/tools'
import { buildCreativeRequest } from '../src/views/creativeChat/generation'
import type { AgentCall, AgentModel, AgentRun } from '../src/views/creativeChat/agent/types'
const models: AgentModel[] = [
  { key: 'create_text:writer', tool: 'create_text', model: 'writer', name: 'Writer', capabilities: {} },
  {
    key: 'create_image:image',
    tool: 'create_image',
    model: 'image',
    name: 'Image',
    capabilities: {},
    config: {
      id: 1,
      scene: 'image',
      model: 'image',
      displayName: 'Image',
      enabled: 1,
      visible: 1,
      sort: 1,
      capabilities: { maxRefImages: 2, ratios: ['1:1'] },
    },
  },
  {
    key: 'synthesize_speech:mimo-v2.5-tts',
    tool: 'synthesize_speech',
    model: 'mimo-v2.5-tts',
    name: 'MiMo',
    capabilities: { voices: ['mimo_default'], outputFormats: ['wav'] },
  },
]
const run = (): AgentRun => ({
  id: 'run',
  prompt: '创作',
  model: 'writer',
  createdAt: 1,
  state: 'planning',
  messages: [],
  steps: [],
  references: [],
  rounds: 1,
  review: false,
})
const call = (extra: Partial<AgentCall> = {}): AgentCall => ({
  id: 'write',
  tool: 'create_text',
  model: 'writer',
  title: '写作',
  prompt: '写脚本',
  assetIds: [],
  inputSteps: [],
  parameters: {},
  ...extra,
})
const plan = (calls: AgentCall[]) => JSON.stringify({ message: '准备创作', calls, done: !calls.length })
const stream = (chunks: Uint8Array[]) =>
  new Response(
    new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(chunk))
        controller.close()
      },
    }),
  )
describe('Agent validated plan boundary', () => {
  it('accepts text-to-image dependencies and rejects forward dependencies', () => {
    const calls = [call(), call({ id: 'image', tool: 'create_image', model: 'image', inputSteps: ['write'] })]
    expect(parseAgentPlan(plan(calls), models, [], run()).calls).toHaveLength(2)
    expect(() => parseAgentPlan(plan(calls.reverse()), models, [], run())).toThrow('尚未规划')
  })
  it.each([
    call({ tool: 'fetch_url' as any }),
    call({ model: 'nonexistent' }),
    call({ parameters: { url: 'https://untrusted.example' } }),
    call({ assetIds: ['invented'] }),
    call({ parameters: { duration: NaN } }),
    call({ id: 'bad id' }),
  ])('rejects unknown or malformed calls before running any step: %j', (invalid) => {
    expect(() =>
      parseAgentPlan(
        plan([call(), { ...invalid, id: invalid.id === 'write' ? 'second' : invalid.id }]),
        models,
        [],
        run(),
      ),
    ).toThrow()
  })
  it('rejects duplicate IDs, disabled models and over-budget plans', () => {
    expect(() => parseAgentPlan(plan([call(), call()]), models, [], run())).toThrow()
    expect(() => parseAgentPlan(plan([call()]), [{ ...models[0], disabledReason: 'closed' }], [], run())).toThrow()
    const r = run()
    r.steps = Array.from({ length: 6 }, (_, i) => ({ ...call({ id: `old${i}` }), state: 'completed', outputs: [] }))
    expect(() => parseAgentPlan(plan([call()]), models, [], r)).toThrow()
  })
  it('keeps private audio, URLs and tokens out of the planner context', () => {
    const r = run()
    const s = { id: 's', title: 's', updatedAt: 1, runs: [r] }
    const context = buildAgentContext(s, r, models, [
      {
        id: 'audio',
        kind: 'audio',
        name: 'recording',
        dataUrl: 'data:audio/wav;base64,SECRET',
        url: 'https://private.example',
      },
    ])
    expect(context).not.toContain('SECRET')
    expect(context).not.toContain('private.example')
    expect(context).toContain('recording')
  })
})
describe('Stream completion and UTF-8 handling', () => {
  it('handles byte-split UTF-8 and only accepts a billing-complete final marker', async () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({ text: '你好世界' }) + '\n' + JSON.stringify({ text: '你好世界', is_end: true }),
    )
    expect(
      await readChatStream(stream([...bytes].map((byte) => new Uint8Array([byte]))), new AbortController().signal),
    ).toBe('你好世界')
    await expect(
      readChatStream(stream([new TextEncoder().encode('{"text":"partial"}\n')]), new AbortController().signal),
    ).rejects.toThrow('响应中断')
  })
  it('surfaces an error after partial output and never accepts partial success', async () => {
    const bytes = new TextEncoder().encode('{"text":"partial"}\n{"code":500,"message":"provider failed"}\n')
    await expect(readChatStream(stream([bytes]), new AbortController().signal)).rejects.toThrow('provider failed')
  })
  it('parses SSE event boundaries and multilingual results split across bytes', async () => {
    const bytes = new TextEncoder().encode('data: {"state":"completed","text":"你好"}\n\n')
    const received: any[] = []
    await readEvents(stream([...bytes].map((byte) => new Uint8Array([byte]))), new AbortController().signal, (data) => {
      received.push(data)
      return true
    })
    expect(received[0].text).toBe('你好')
  })
})
describe('Creative tool requests', () => {
  it('feeds completed writing into speech and validates its maximum length', () => {
    const c = call({ tool: 'synthesize_speech', model: 'mimo-v2.5-tts', prompt: '温柔地朗读' })
    const asset = { id: 'text', kind: 'text' as const, name: 'script', text: '你好，欢迎来到慢花' }
    expect(prepareTool(c, models[2], [asset]).body).toMatchObject({
      text: asset.text,
      instruction: c.prompt,
      voice: 'mimo_default',
    })
    expect(() => prepareTool(c, models[2], [{ ...asset, text: '字'.repeat(2001) }])).toThrow('2000')
  })
  it('rejects unsupported references instead of silently dropping them', () => {
    expect(() =>
      prepareTool(call(), models[0], [{ id: 'v', kind: 'video', name: 'video', url: 'https://cdn.example/a.mp4' }]),
    ).toThrow('不支持')
  })
  it('builds Suno, transcription and Tripo requests using existing workbench adapters', () => {
    const music = { ...models[0], tool: 'create_music' as const, model: 'suno-v6' }
    expect(
      prepareTool(
        call({ tool: 'create_music', model: 'suno-v6', parameters: { instrumental: true, style: 'jazz' } }),
        music,
        [],
      ).body,
    ).toMatchObject({ mv: 'chirp-hawk', modelVersion: 'v6', customStyle: 'jazz', instrumental: true })
    const asr = { ...models[0], tool: 'transcribe_audio' as const, model: 'mimo-v2.5-asr' }
    const c = call({ tool: 'transcribe_audio', model: asr.model })
    expect(() => prepareTool(c, asr, [])).toThrow('MP3')
    expect(
      prepareTool(c, asr, [{ id: 'a', kind: 'audio', name: 'a', dataUrl: 'data:audio/wav;base64,AAAA' }]).body
        ?.language,
    ).toBe('auto')
    const tripo = { ...models[0], tool: 'create_3d' as const, model: 'v2.0-20240919' }
    expect(
      prepareTool(call({ tool: 'create_3d', model: tripo.model }), tripo, [
        { id: 'i', kind: 'image', url: 'https://cdn.example/a.png', name: 'a' },
      ]).body,
    ).toMatchObject({ type: 'image_to_model', model_version: 'v2.0-20240919', fileList: ['https://cdn.example/a.png'] })
  })
  it('supports Kling models, maps first/last frames, and rejects invalid durations', () => {
    const config = {
      ...models[1].config!,
      scene: 'video' as const,
      model: 'kling-3.0-turbo',
      capabilities: { runtimeMode: 'keling', ratios: ['16:9'], resolutions: ['720p'], durations: [3, 5, 15] },
    }
    const refs = [{ id: 'i', kind: 'image' as const, name: 'a', url: 'https://cdn.example/a.png' }]
    expect(
      buildCreativeRequest(config, '镜头推进', refs, { ratio: '16:9', resolution: '720p', duration: '15' }).data,
    ).toMatchObject({ mode: 'keling', model: config.model, image_url: refs[0].url, seconds: 15 })
    expect(() =>
      buildCreativeRequest(config, '镜头推进', refs, { ratio: '16:9', resolution: '720p', duration: '2' }),
    ).toThrow('时长')
    expect(() =>
      buildCreativeRequest({ ...config, model: 'kling-v3', capabilities: { ...config.capabilities, durations: [5, 10] } }, '镜头推进', [...refs, { ...refs[0], id: 'end' }], {
        ratio: '16:9',
        resolution: '720p',
        duration: '10',
      }),
    ).toThrow('首尾帧')
  })
})

it('rejects a missing tool ID and parameters that belong to a different tool', () => {
  expect(() => parseAgentPlan(plan([{ ...call(), id: undefined } as any]), models, [], run())).toThrow()
  expect(() => parseAgentPlan(plan([call({ parameters: { duration: 5 } })]), models, [], run())).toThrow()
})
it('handles CRLF SSE boundaries split between network chunks', async () => {
  const bytes = new TextEncoder().encode('data: {"text":"你好"}\r\n\r\n')
  const received: any[] = []
  await readEvents(stream([...bytes].map((byte) => new Uint8Array([byte]))), new AbortController().signal, (data) => {
    received.push(data)
    return true
  })
  expect(received[0].text).toBe('你好')
})
