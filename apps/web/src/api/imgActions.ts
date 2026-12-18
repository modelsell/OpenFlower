import type { GptImage26Options } from '@/views/image/gptImage26Options'
import post, { get } from '@/utils/request'

export default class ImgActionsApi {
  static info(id: string) {
    return get({
      url: '/picWish/picResult',
      data: {
        id,
      },
    })
  }
  static del(id: number) {
    return post({
      url: '/picWish/delPic',
      data: {
        id,
      },
    })
  }
  static list(data: {
    page: number
    size: number
    type?: ImgActions.actionsTypes
  }) {
    return get<WishRsp.BaseList<WishRsp.Matting>>({
      url: '/picWish/getPicList',
      data,
    })
  }
  /**
   * @description: 新增抠图任务
   */
  static add(image_url: string, canvasId?: string) {
    return post<{
      task_id: string
    }>({
      url: '/picWish/segment',
      data: {
        image_url,
        ...(canvasId ? { canvasId } : {}),
      },
    })
  }

  /**
 * @description: 新增图片上色
 */
  static addColorize(image_url: string, canvasId?: string) {
    return post<{
      task_id: string
    }>({
      url: '/picWish/colorize',
      data: {
        image_url,
        ...(canvasId ? { canvasId } : {}),
      },
    })
  }


  /**
 * @description: 新增风格迁移
 */
  static addImgStyle(image_url: string, style_url: string, canvasId?: string) {
    return post<{
      task_id: string
    }>({
      url: '/picWish/imgStyle',
      data: {
        image_url,
        style_url,
        ...(canvasId ? { canvasId } : {}),
      },
    })
  }
  /**
   * @description:新增变清晰任务
   */
  static addScale(image_url: string, upscaleFactor: number, canvasId?: string) {
    return post<{
      task_id: string
    }>({
      url: '/picWish/scale',
      data: {
        image_url,
        upscale_factor: upscaleFactor,
        ...(canvasId ? { canvasId } : {}),
      },
    })
  }
  /**
   * @description: 新增图片增强任务
   * @param image_url 图片URL
   * @param output_quality 输出质量(1-100可选)
   * @param output_format 输出格式(jpg/png/JPG/PNG可选)
   */
  static addEnhance(image_url: string, output_quality?: number, output_format?: 'jpg' | 'png' | 'JPG' | 'PNG', canvasId?: string) {
    return post<{
      task_id: string
    }>({
      url: '/picWish/enhance',
      data: {
        image_url,
        ...(output_quality && { output_quality }),
        ...(output_format && { output_format }),
        ...(canvasId ? { canvasId } : {}),
      },
    })
  }

  /**
   * @description: 多角度生成
   */
  static addMultiAngle(data: {
    image_url: string
    horizontal_angle: number
    vertical_angle: number
    zoom: number
    canvasId?: string
  }) {
    return post<{
      imageUrl?: string
      rawImageUrl?: string
      requestId?: string
      data?: any
    }>({
      url: '/picWish/multiAngle',
      data,
    })
  }

  /**
   * @description: 新增创意海报生成任务
   */
  static addPoster(data: {
    title: string
    sub_title?: string
    body_text?: string
    prompt_text_zh?: string
    prompt_text_en?: string
    wh_ratios?: '横版' | '竖版'
    lora_name?: string
    lora_weight?: number
    ctrl_ratio?: number
    ctrl_step?: number
    creative_title_layout?: boolean
  }) {
    return post<{
      task_id: string
    }>({
      url: '/picWish/generatePoster',
      data,
    })
  }

  /**
   * @description: 图片处理通用方法（去水印 / 局部重绘 等）
   */
  static modifyPic(data: Partial<GptImage26Options> & {
    type: string
    imageUrl: string
    areas?: Array<{ x: number; y: number; w: number; h: number }>
    /** 局部重绘单选区 */
    area?: { x: number; y: number; w: number; h: number }
    /** 局部重绘提示词 */
    prompt?: string
    /** 局部重绘选用的图编辑模型 */
    model?: string
    /** 输出图比例(如 '3:4' / '16:9' / '1:1'),传给上游模型的 aspect_ratio */
    scale?: string
    /** 输出图尺寸(如 '2K' / '1024x1024'),与 scale 二选一,各模型支持不同 */
    size?: string
    layerDecomposition?: boolean
    background?: 'auto' | 'opaque' | 'transparent'
    optimizePromptMode?: 'standard' | 'fast'
    watermark?: boolean
    outputFormat?: GptImage26Options['outputFormat']
    imageWidth?: number
    imageHeight?: number
    canvasId?: string
  }) {
    const url = data.type === 'inpaint' ? '/picWish/inpaint' : '/picWish/watermark'
    return post<{
      imageURL?: string
      modifyImageUrl?: string
      requestId?: string
    }>({
      url,
      data,
    })
  }

}
