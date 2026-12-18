import post, { get } from '@/utils/request'

export default class VideoEnhanceApi {
  static superResolve(video_url: string, resolution: '720P' | '1080P', canvasId?: string) {
    return post<{
      job_id: string
      request_id: string
    }>({
      url: '/videoEnhance/superResolve',
      data: {
        video_url,
        resolution,
        ...(canvasId ? { canvasId } : {}),
      },
    })
  }

  static result(jobId: string) {
    return get<{
      state: string
      progress?: number | string
      video_url?: string
      cover_url?: string | null
      message?: string
    }>({
      url: '/videoEnhance/result',
      data: { id: jobId },
    })
  }
}
