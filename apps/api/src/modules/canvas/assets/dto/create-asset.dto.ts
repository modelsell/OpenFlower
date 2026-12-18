import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsArray, IsObject } from 'class-validator';

export class CreateAssetDto {
  @ApiPropertyOptional({ enum: ['image', 'video', 'text', 'audio'] })
  @IsOptional()
  @IsIn(['image', 'video', 'text', 'audio'])
  type?: 'image' | 'video' | 'text' | 'audio';

  @ApiPropertyOptional({ enum: ['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'] })
  @IsOptional()
  @IsIn(['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'])
  category?: 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverUrl?: string;

  @ApiPropertyOptional({ enum: ['text', 'image', 'video', 'music', 'audio'], description: '节点类型（提示词资产的目标节点类型）' })
  @IsOptional()
  @IsIn(['text', 'image', 'video', 'music', 'audio'])
  nodeType?: 'text' | 'image' | 'video' | 'music' | 'audio';

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  projectId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceNodeId?: string;

  @ApiPropertyOptional({ description: '是否公开 0/1' })
  @IsOptional()
  @IsInt()
  isPublic?: number;

  @ApiPropertyOptional({ description: '团队ID（入库为团队资产）' })
  @IsOptional()
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional({ description: 'èµ„äº§æºä¿¡æ¯(json)' })
  @IsOptional()
  @IsObject()
  source?: Record<string, any>;
}
