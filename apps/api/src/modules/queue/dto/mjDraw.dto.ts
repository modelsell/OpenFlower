import { IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, Max, MaxLength, Min, ValidateBy, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { isGptImage26Model } from '@/common/utils/gptImage26Request';

function IsImageDimension(): PropertyDecorator {
  return ValidateBy({
    name: 'isImageDimension',
    validator: {
      validate(value, args) {
        const body = args.object as Record<string, any>;
        const is26 = [body.model, body.catalogModel, body.version, body.mode].some(isGptImage26Model);
        return Number.isSafeInteger(value) && value >= (is26 ? 16 : 768) && value <= (is26 ? Number.MAX_SAFE_INTEGER : 4096);
      },
      defaultMessage: () => '图片宽高必须为支持范围内的整数',
    },
  });
}

export class GptImageReferenceDto {
  @IsOptional()
  @IsString()
  @MaxLength(20971520)
  image_url?: string;

  @IsOptional()
  @IsString()
  file_id?: string;
}

export class GptImageSvgReasoningDto {
  @IsOptional()
  @IsIn(['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'])
  effort?: 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max' | null;
}

export class GptImageSvgDto {
  @IsString()
  @IsNotEmpty()
  model: string;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GptImageSvgReasoningDto)
  reasoning?: GptImageSvgReasoningDto;
}

export class MjDrawDto {
  @ApiProperty({ example: 'mj', description: '模型' })
  @IsNotEmpty()
  model: string;

  @ApiProperty({
    example:
      'close-up polaroid photo, of a little joyful cute panda, in the forest, sun rays coming, photographic, sharp focus, depth of field, soft lighting, heigh quality, 24mm, Nikon Z FX',
    description: '绘画提示词！',
    required: true,
  })
  @IsOptional()
  prompt: string;

  @ApiProperty({ example: '--ar 16:9 --c 0', description: '除了prompt的额外参数' })
  @IsOptional()
  extraParam?: string;

  @ApiProperty({ example: 'https://xsdasdasd.com', description: '垫图图片地址' })
  @IsOptional()
  imgUrl?: string;

  @ApiProperty({ example: 1, description: '绘画动作 绘图、放大、变幻、图生图' })
  @IsOptional()
  action: string;

  @ApiProperty({ example: 1, description: '变体或者放大的序号' })
  @IsOptional()
  orderId: number;

  @ApiProperty({ example: 1, description: '绘画的DBID' })
  @IsOptional()
  drawId: number;

  @ApiProperty({ example: 1, description: '绘画的种子id' })
  @IsOptional()
  messageId: string;

  @ApiProperty({ example: 1, description: '操作类型' })
  @IsOptional()
  operation: string;

  @ApiProperty({ example: 1, description: '任务ID' })
  @IsOptional()
  taskId: string;

  @ApiProperty({ example: 1, description: '图片数组' })
  @IsOptional()
  base64Array: string;

  @ApiProperty({ example: 1, description: '图片数组' })
  @IsOptional()
  sourceBase64: string;

  @ApiProperty({ example: 1, description: '图片数组' })
  @IsOptional()
  targetBase64: string;

  @ApiProperty({ example: 1, description: '图片通道' })
  @IsOptional()
  channelType: string;

  @ApiProperty({ example: 'fast', description: '任务通道' })
  @IsOptional()
  type?: string;

  @ApiProperty({ example: 1, description: '图片' })
  @IsOptional()
  base64: string;

  @ApiProperty({ example: 1, description: '局部重绘图片' })
  @IsOptional()
  maskBase64: string;

  @ApiProperty({ example: '提示词', description: '中文提示词' })
  @IsOptional()
  chinese_prompt: string;

  @ApiProperty({ example: 'flux', description: '版本号Flux模型版本' })
  @IsOptional()
  version?: string;

  @ApiProperty({ example: 'flux', description: '模型名称' })
  @IsOptional()
  mode?: string;

  @ApiProperty({ example: '1:1', description: '比例' })
  @IsOptional()
  scale?: string;

  @ApiProperty({ example: '1024x1024', description: '图片尺寸（seedream模型使用）' })
  @IsOptional()
  size?: string;

  @ApiProperty({ example: ['image_url1', 'image_url2'], description: '参考图片数组（seedream模型使用）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  image?: string[];

  @ApiProperty({ example: 'gemini-3.1-flash-image-preview', description: '后台模型展示配置中的模型标识' })
  @IsOptional()
  @IsString()
  catalogModel?: string;

  @IsOptional()
  @IsString()
  aspectRatio?: string;

  @IsOptional()
  @IsString()
  resolution?: string;

  @IsOptional()
  @IsString()
  outputFormat?: string;

  @IsOptional()
  @IsString()
  quality?: string;

  @IsOptional()
  @IsImageDimension()
  width?: number;

  @IsOptional()
  @IsImageDimension()
  height?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  seed?: number;

  @IsOptional()
  @IsString()
  negativePrompt?: string;

  @IsOptional()
  @IsBoolean()
  promptExpansion?: boolean;

  @IsOptional()
  @IsBoolean()
  thinkingMode?: boolean;

  @IsOptional()
  @IsBoolean()
  webSearch?: boolean;

  @IsOptional()
  @IsBoolean()
  imageSearch?: boolean;

  @IsOptional()
  @IsBoolean()
  layerDecomposition?: boolean;

  @IsOptional()
  @IsIn(['auto', 'opaque', 'transparent'])
  background?: 'auto' | 'opaque' | 'transparent';

  @IsOptional()
  @IsIn(['standard', 'fast'])
  optimizePromptMode?: 'standard' | 'fast';

  @IsOptional()
  @IsBoolean()
  watermark?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GptImageReferenceDto)
  images?: GptImageReferenceDto[];

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GptImageReferenceDto)
  mask?: GptImageReferenceDto;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GptImageReferenceDto)
  markup?: GptImageReferenceDto;

  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  complexity?: 'low' | 'medium' | 'high';

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  outputCompression?: number;

  @IsOptional()
  @IsIn(['auto', 'low'])
  moderation?: 'auto' | 'low';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  n?: number;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(16)
  frameCount?: number;

  @IsOptional()
  @IsInt()
  @Min(20)
  @Max(2000)
  frameDurationMs?: number;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => GptImageSvgDto)
  svg?: GptImageSvgDto;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  safetyIdentifier?: string | null;

  @IsOptional()
  @IsString()
  user?: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ obj, key }) => obj[key])
  stream?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3)
  partialImages?: number;

  @ApiProperty({ example: 'c_1720000000_xxxxxx', description: '画布ID（用于团队共享扣费归属）' })
  @IsOptional()
  canvasId?: string;

  @ApiProperty({ example: 'node_1720000000_xxxxxx', description: '画布节点ID' })
  @IsOptional()
  canvasNodeId?: string;
}
