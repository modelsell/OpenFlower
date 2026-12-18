import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDefined, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, Max, ValidateNested } from 'class-validator';

class InpaintAreaDto {
  @IsNumber()
  @Min(0)
  x: number;

  @IsNumber()
  @Min(0)
  y: number;

  @IsNumber()
  @Min(1)
  w: number;

  @IsNumber()
  @Min(1)
  h: number;
}

export class InpaintImageDto {
  @IsString()
  @IsNotEmpty()
  imageUrl: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => InpaintAreaDto)
  area: InpaintAreaDto;

  @IsString()
  @IsNotEmpty()
  prompt: string;

  @IsString()
  @IsNotEmpty()
  model: string;

  @IsInt()
  @Min(1)
  imageWidth: number;

  @IsInt()
  @Min(1)
  imageHeight: number;

  @IsOptional()
  @IsString()
  scale?: string;

  @IsOptional()
  @IsString()
  size?: string;

  @IsOptional()
  @IsString()
  canvasId?: string;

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
  @IsIn(['png', 'jpeg', 'webp'])
  outputFormat?: 'png' | 'jpeg' | 'webp';

  @IsOptional()
  @IsIn(['auto', 'low', 'medium', 'high', 'xhigh', 'max'])
  quality?: string;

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
  @IsBoolean()
  @Transform(({ obj, key }) => obj[key])
  stream?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3)
  partialImages?: number;
}
