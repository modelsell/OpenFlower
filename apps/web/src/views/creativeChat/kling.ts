import type { ModelDisplayConfig } from '@/api/modelDisplayConfig'
export const isKlingModel = (config?: Pick<ModelDisplayConfig, 'model' | 'capabilities'>) =>
  config?.capabilities?.runtimeMode === 'keling' || /^kling[-_]/i.test(config?.model || '')

export function klingDurations(config: ModelDisplayConfig) {
  return config.model === 'kling-3.0-turbo' ? Array.from({ length: 13 }, (_, i) => String(i + 3)) : ['5', '10']
}

export function buildKlingRequest(
  config: ModelDisplayConfig,
  prompt: string,
  images: string[],
  videos: string[],
  settings: { ratio: string; resolution: string; duration: string },
) {
  if (videos.length) throw new Error('当前可灵通道不支持视频参考，请使用图片或文字')
  if (images.length > 2) throw new Error('当前可灵通道最多接收首尾两张参考图')
  const duration = settings.duration || '5'
  if (!klingDurations(config).includes(duration)) throw new Error('当前可灵模型不支持该时长')
  if (images.length === 2 && config.model !== 'kling-3.0-turbo' && duration !== '5')
    throw new Error('首尾帧模式目前只支持 5 秒，请调整时长')
  const ratio = settings.ratio || '16:9'
  if (!['16:9', '9:16', '1:1'].includes(ratio)) throw new Error('可灵支持 16:9、9:16 或 1:1 比例')
  const resolution = settings.resolution || '720p'
  if (!['720p', '1080p'].includes(resolution)) throw new Error('当前可灵通道支持 720p 或 1080p')
  return {
    url: '/queue/addLumaVideoQueue',
    data: {
      mode: 'keling',
      model: config.capabilities?.runtimeModel || config.model,
      catalogModel: config.model,
      user_prompt: prompt,
      cnPrompt: prompt,
      enPrompt: prompt,
      prompt,
      seconds: Number(duration),
      aspect_ratio: ratio,
      resolution,
      kelingMode: resolution === '1080p' || config.model.includes('v2-6') ? 'pro' : 'std',
      ...(images[0] ? { image_url: images[0] } : {}),
      ...(images[1] ? { image_tail: images[1] } : {}),
    },
  }
}
