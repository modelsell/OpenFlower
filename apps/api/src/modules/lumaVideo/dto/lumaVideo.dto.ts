import { IsNotEmpty, IsOptional, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { isSeedance25Model } from '../common/seedanceModel';

export class lumaVideoAddDto {
  @ApiProperty({ description: '图片链接', required: false })
  @IsOptional()
  image_url?: string;

  @ApiProperty({ description: '提示词' })
  @ValidateIf((body) => !isSeedance25Model(body.model) && !isSeedance25Model(body.catalogModel))
  @IsNotEmpty({ message: '提示词不能为空' })
  user_prompt: string;

  @IsOptional()
  quality?: string;

  @ApiProperty({ description: '比例' })
  @ValidateIf((body) => !isSeedance25Model(body.model) && !isSeedance25Model(body.catalogModel))
  @IsNotEmpty({ message: '比例不能为空' })
  aspect_ratio: string;

  @ApiProperty({ description: '延长视频继承提示语', required: false })
  @IsOptional()
  expand_prompt?: string;

  @ApiProperty({ description: '延长视频链接', required: false })
  @IsOptional()
  video_url?: string;

  @IsOptional()
  video?: string;

  @IsOptional()
  input_video?: string;

  @ApiProperty({ description: '任务 ID', required: false })
  @IsOptional()
  task_id?: string;

  @ApiProperty({ description: '视频时长', required: false })
  @IsOptional()
  seconds?: number;

  @IsOptional()
  duration?: number;

  @ApiProperty({ description: '运行时通道' })
  @IsNotEmpty({ message: '模式不能为空' })
  mode: lumaVideo.lumaPlatform;

  @ApiProperty({ description: '运行时模型' })
  @IsNotEmpty({ message: '模型不能为空' })
  model: string;

  @ApiProperty({ description: '后台模型配置标识', required: false })
  @IsOptional()
  catalogModel?: string;

  @IsOptional()
  uiModel?: string;

  @ApiProperty({ description: '中文提示词' })
  @ValidateIf((body) => !isSeedance25Model(body.model) && !isSeedance25Model(body.catalogModel))
  @IsNotEmpty({ message: '中文提示词不能为空' })
  cnPrompt: string;

  @ApiProperty({ description: '英文提示词' })
  @ValidateIf((body) => !isSeedance25Model(body.model) && !isSeedance25Model(body.catalogModel))
  @IsNotEmpty({ message: '英文提示词不能为空' })
  enPrompt: string;

  @IsOptional()
  negative_prompt?: string;

  @IsOptional()
  cfg_scale?: number;

  @IsOptional()
  kelingMode?: 'std' | 'pro';

  @IsOptional()
  camera_control?: lumaVideo.KeLing.Params['camera_control'];

  @IsOptional()
  image_tail?: string;

  @IsOptional()
  pikaMode?: '1.0' | '1.5';

  @IsOptional()
  sfx?: boolean;

  @IsOptional()
  frameRate?: number;

  @IsOptional()
  guidanceScale?: number;

  @IsOptional()
  motion?: number;

  @IsOptional()
  style?: string;

  @IsOptional()
  template?: string;

  @IsOptional()
  prompt_optimizer?: boolean;

  @IsOptional()
  subject_reference?: any[];

  @IsOptional()
  subjectsList?: any[];

  @IsOptional()
  resolution?: string;

  @ApiProperty({ description: 'Seedance 2.5 草稿模式，仅支持 480p', required: false })
  @IsOptional()
  draft?: boolean;

  @ApiProperty({ description: 'Seedance 2.5 草稿精渲的公开任务 ID', required: false })
  @IsOptional()
  draft_task_id?: string;

  @IsOptional()
  service_tier?: 'default' | 'flex';

  @IsOptional()
  canvasId?: string;

  @IsOptional()
  canvasNodeId?: string;

  @IsOptional()
  images?: string[];

  @IsOptional()
  head_image?: string;

  @IsOptional()
  tail_image?: string;

  @IsOptional()
  first_frame_url?: string;

  @IsOptional()
  first_image_url?: string;

  @IsOptional()
  last_frame_url?: string;

  @IsOptional()
  last_image_url?: string;

  @IsOptional()
  reference_video_urls?: string[];

  @IsOptional()
  audio_url?: string;

  @IsOptional()
  audioUrl?: string;

  @IsOptional()
  audio_urls?: string[];

  @IsOptional()
  reference_audio_urls?: string[];

  @IsOptional()
  reference_audio_metas?: any[];

  @IsOptional()
  reference_video_metas?: any[];

  @IsOptional()
  reference_image_urls?: string[];

  @IsOptional()
  omni_reference_task_type?: 'auto' | 'reference' | 'edit' | 'extend';

  @IsOptional()
  output_format?: 'mp4' | 'mov';

  @IsOptional()
  return_last_frame?: boolean;

  @IsOptional()
  tools?: Array<{ type: 'web_search' }>;

  @IsOptional()
  content?: any[];

  @IsOptional()
  priority?: number;

  @IsOptional()
  execution_expires_after?: number;

  @IsOptional()
  safety_identifier?: string;

  @IsOptional()
  seedance_advanced_enabled?: boolean;

  @IsOptional()
  generate_audio?: boolean;

  @IsOptional()
  watermark?: boolean;

  @IsOptional()
  callback_url?: string;

  @IsOptional()
  external_task_id?: string;

  @IsOptional()
  // Legacy clients may still send this; Seedance native requests ignore it.
  use_real_person?: boolean;

  @IsOptional()
  shot_type?: string;

  @IsOptional()
  prompt_extend?: boolean;

  @IsOptional()
  enhance_prompt?: boolean;

  @IsOptional()
  ratio?: string;

  @IsOptional()
  aspect?: string;

  @IsOptional()
  img_url?: string;

  @IsOptional()
  audio?: boolean;

  @IsOptional()
  hd?: boolean;

  @IsOptional()
  preset?: string;
}

export class lumaVideoUpdateDto extends lumaVideoAddDto {
  @ApiProperty({ description: 'ID' })
  @IsNotEmpty({ message: 'id不能为空' })
  id: number;
}

export class lumaVideoFindDto {
  @IsOptional()
  page?: number;

  @IsOptional()
  pageSize?: number;
}

export class lumaVideoDelDto {
  @ApiProperty({ description: 'ID' })
  @IsNotEmpty({ message: 'id不能为空' })
  id: number;
}
