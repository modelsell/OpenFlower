import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, IsOptional, IsString, IsObject } from 'class-validator';

export class UpdateAssetDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  url?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverUrl?: string;

  @ApiPropertyOptional({ enum: ['text', 'image', 'video', 'music', 'audio'] })
  @IsOptional()
  @IsIn(['text', 'image', 'video', 'music', 'audio'])
  nodeType?: 'text' | 'image' | 'video' | 'music' | 'audio';

  @ApiPropertyOptional({ enum: ['image', 'video', 'text', 'audio'] })
  @IsOptional()
  @IsIn(['image', 'video', 'text', 'audio'])
  type?: 'image' | 'video' | 'text' | 'audio';

  @ApiPropertyOptional({ enum: ['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'] })
  @IsOptional()
  @IsIn(['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'])
  category?: 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop';

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiPropertyOptional({ description: '是否公开 0/1' })
  @IsOptional()
  @IsInt()
  isPublic?: number;

  @ApiPropertyOptional({ description: '团队ID（>0 为团队资产，<=0 为个人）' })
  @IsOptional()
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional({ description: 'èµ„äº§æºä¿¡æ¯(json)' })
  @IsOptional()
  @IsObject()
  source?: Record<string, any>;
}
