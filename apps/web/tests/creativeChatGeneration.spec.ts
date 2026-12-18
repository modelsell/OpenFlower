import { describe, expect, it } from 'vitest'
import {
  buildCreativeRequest,
  modelSettings,
  parseGenerationEvent,
  safeMediaUrl,
} from '../src/views/creativeChat/generation'
import type { ModelDisplayConfig } from '../src/api/modelDisplayConfig'

const imageModel: ModelDisplayConfig = {
  id: 1,
  scene: 'image',
  model: 'gpt-image-2',
  displayName: 'Image',
  sort: 1,
  visible: 1,
  enabled: 1,
  capabilities: { maxRefImages: 2, ratios: ['1:1', '16:9'], sizes: ['1K', '2K'] },
}
const settings = { ratio: '16:9', resolution: '2K', duration: '' }
const reference = { id: 'ref', kind: 'image' as const, url: 'https://cdn.example.com/image.png', name: 'reference' }

describe('creative agent media requests', () => {
  it('preserves catalog identity, user settings and references through the existing image queue', () => {
    expect(buildCreativeRequest(imageModel, '保留主体，背景改为蓝色', [reference], settings)).toMatchObject({
      url: '/queue/addMjDrawQueue',
      data: { catalogModel: 'gpt-image-2', aspectRatio: '16:9', resolution: '2K', image: [reference.url] },
    })
  })
  it('rejects disabled models, unsupported references and stale model parameters before billing', () => {
    expect(() => buildCreativeRequest({ ...imageModel, enabled: 0 }, 'test', [], settings)).toThrow('不可用')
    expect(() => buildCreativeRequest(imageModel, 'test', [{ ...reference, kind: 'video' }], settings)).toThrow(
      '不能接收视频',
    )
    expect(() => buildCreativeRequest(imageModel, 'test', [reference, reference, reference], settings)).toThrow(
      '最多支持 2',
    )
    expect(() => buildCreativeRequest(imageModel, 'test', [], { ...settings, resolution: '8K' })).toThrow('分辨率')
    expect(() =>
      buildCreativeRequest(imageModel, 'test', [{ ...reference, url: 'blob:unfinished' }], settings),
    ).toThrow('尚未上传')
  })
  it('builds model-specific image-to-video and video-edit requests without a canvas dependency', () => {
    const model: ModelDisplayConfig = {
      ...imageModel,
      scene: 'video',
      model: 'wan2.7',
      capabilities: {
        ratios: ['16:9'],
        resolutions: ['1080P'],
        durations: [5],
        maxRefVideos: 1,
        supportsRefVideo: true,
      },
    }
    const config = { ratio: '16:9', resolution: '1080P', duration: '5' }
    expect(buildCreativeRequest(model, '轻轻转动', [reference], config)).toMatchObject({
      url: '/queue/addLumaVideoQueue',
      data: { model: 'wan2.7-r2v', images: [reference.url], catalogModel: 'wan2.7' },
    })
    expect(
      buildCreativeRequest(
        model,
        '换成日落光线',
        [{ ...reference, kind: 'video', url: 'https://cdn.example.com/input.mp4' }],
        config,
      ).data,
    ).toMatchObject({ model: 'wan2.7-videoedit', reference_video_urls: ['https://cdn.example.com/input.mp4'] })
  })
  it('exposes only configured controls and respects hidden image controls', () => {
    expect(
      modelSettings({ ...imageModel, capabilities: { ...imageModel.capabilities, hideRatio: true } }).ratios,
    ).toEqual([])
    expect(modelSettings(imageModel).durations).toEqual([])
  })
})

describe('generation progress and media boundaries', () => {
  it('accepts both current raw SSE and historical envelopes, including multiple images', () => {
    const raw = {
      type: 'result',
      imageUrls: [{ url: reference.url }, { url: 'https://cdn.example.com/other.png' }],
      imageUrl: reference.url,
    }
    expect(parseGenerationEvent('image', raw)).toMatchObject({
      status: 'completed',
      outputs: [reference.url, 'https://cdn.example.com/other.png'],
    })
    expect(parseGenerationEvent('image', { data: raw })).toEqual(parseGenerationEvent('image', raw))
  })
  it('requires retrievable output URLs for success and never marks a stream problem as job failure', () => {
    expect(parseGenerationEvent('video', { state: 'completed', videoUrl: '' })?.status).toBe('disconnected')
    expect(parseGenerationEvent('image', { type: 'error', message: 'fetch error' })?.status).toBe('disconnected')
    expect(parseGenerationEvent('image', { type: 'error', status: 'FAILURE', message: '余额不足' })).toMatchObject({
      status: 'failed',
      error: '余额不足',
    })
    expect(
      parseGenerationEvent('video', { state: 'completed', videoUrl: 'https://cdn.example.com/done.mp4' })?.status,
    ).toBe('completed')
    expect(parseGenerationEvent('image', { type: 'progress', progress: '37%' })).toMatchObject({
      progress: 37,
      status: 'running',
    })
  })
  it('ignores heartbeats and rejects executable or credential-bearing media URLs', () => {
    expect(parseGenerationEvent('image', { type: 'heartbeat' })).toBeNull()
    for (const url of [
      'javascript:alert(1)',
      'data:text/html,test',
      'https://name:password@example.com/a',
      '/relative.png',
    ])
      expect(safeMediaUrl(url)).toBe('')
  })
})
