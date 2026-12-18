declare namespace lumaVideo {
  type lumaStatus = 'pending' | 'completed' | 'processing' | 'failed'
  type lumaPlatform =
    | "lumaGo"
    | "lumaOther"
    | "lumaYiFeng"
    | "lumaGPTNB"
    | "lumaBigModel"
    | "lumaRunwayModel"
    | "lumaYiFeng"
    | "keling"
    | "lumaPikaModel"
    | "sora2Model"
    | "veoModel"
    | "seedanceModel"
    | "wanModel"
    | "grokModel"
    | "viduModule"
    | "minimaxModel"

  interface lumaBody {
    id?: number
    enPrompt: any
    cnPrompt:string
    user_prompt: string
    aspect_ratio: string
    image_url?: string
    expand_prompt?: string | null
    video_url?: string | null
    task_id?: string
    mode: lumaPlatform
    seconds: number
    cfg_scale:number
    negative_prompt?: string
    kelingMode?: string
    camera_control: camera_control
    image_tail: string
    model: string
		catalogModel?: string
		images?: string[]
		reference_video_urls?: string[]
		audio_url?: string
		resolution?: string
		ratio?: string
		generate_audio?: boolean
		watermark?: boolean
    draft?: boolean
    draft_task_id?: string
    style?: string
    sfx: boolean
    frameRate: number
    motion: number
    guidanceScale:number
    hd?: boolean

  }
  interface lumaDraftFinalBody {
    mode: 'seedanceModel'
    model: string
    catalogModel?: string
    draft: false
    draft_task_id: string
    resolution: '1080p'
    output_format?: 'mp4' | 'mov'
    return_last_frame?: boolean
    watermark?: boolean
  }
  interface camera_control{
    config:controlList
    type: '' | 'simple' | 'down_back' | 'forward_up' | 'right_turn_forward' | 'left_turn_forward'
  }
  interface controlList{
    horizontal:number
    vertical:number
    pan:number
    tilt:number
    roll:number
    zoom:number
  }

  interface lumaRsponse {
    created_at: string
    estimate_wait_seconds: null | string
    id: string
    liked: string
    prompt: string
    state: lumaStatus
    video: null | lumaVideo
  }
  interface lumaVideo {
    height: number
    width: number
    url: string
    thumbnail: string
  }

  interface lumaJobData {
    id: number
    luma_video_id: string
  }

  interface lumaInfo {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    image_url: string
    user_prompt: string
    aspect_ratio: string
    video_url: null | string
    cover_url?: null | string
    status: lumaStatus
    luma_video_id: string
    video_info: Videoinfo | null
    failed_reason: string
    jobId: string
    userId: number
    mode: lumaPlatform
    model?: string
    catalogModel?: string
  }

  interface Videoinfo {
    catalogModel?: string
    draft?: boolean
    draft_task_id?: string
    output_format?: string
    return_last_frame?: boolean
    watermark?: boolean
    id: string
    liked: null
    state: string
    video: Video
    prompt: string
    created_at: string
    estimate_wait_seconds: null
  }

  interface Video {
    url: string
    width: number
    height: number
    thumbnail: null
  }
}
