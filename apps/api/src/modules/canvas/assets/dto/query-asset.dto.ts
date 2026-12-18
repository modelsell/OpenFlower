import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString } from 'class-validator';

export class QueryMyAssetsDto {
  @ApiPropertyOptional({ enum: ['image', 'video', 'text', 'audio'] })
  @IsOptional()
  @IsIn(['image', 'video', 'text', 'audio'])
  type?: 'image' | 'video' | 'text' | 'audio';

  @ApiPropertyOptional({ enum: ['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'] })
  @IsOptional()
  @IsIn(['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'])
  category?: 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop';

  @ApiPropertyOptional({ description: '搜索关键字' })
  @IsOptional()
  @IsString()
  q?: string;
}

export class QueryPublicAssetsDto {
  @ApiPropertyOptional({ enum: ['image', 'video', 'text', 'audio'] })
  @IsOptional()
  @IsIn(['image', 'video', 'text', 'audio'])
  type?: 'image' | 'video' | 'text' | 'audio';

  @ApiPropertyOptional({ enum: ['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'] })
  @IsOptional()
  @IsIn(['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'])
  category?: 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop';

  @ApiPropertyOptional({ description: '搜索关键字' })
  @IsOptional()
  @IsString()
  q?: string;
}

export class QueryRecentAssetsDto {
  @ApiPropertyOptional({ description: '数量限制' })
  @IsOptional()
  @IsInt()
  limit?: number;
}

export class QueryTeamAssetsDto {
  @ApiPropertyOptional({ description: '团队ID' })
  @IsOptional()
  @IsInt()
  teamId?: number;

  @ApiPropertyOptional({ enum: ['image', 'video', 'text', 'audio'] })
  @IsOptional()
  @IsIn(['image', 'video', 'text', 'audio'])
  type?: 'image' | 'video' | 'text' | 'audio';

  @ApiPropertyOptional({ enum: ['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'] })
  @IsOptional()
  @IsIn(['image', 'audio', 'video', 'prompt', 'role', 'scene', 'prop'])
  category?: 'image' | 'audio' | 'video' | 'prompt' | 'role' | 'scene' | 'prop';

  @ApiPropertyOptional({ description: '搜索关键字' })
  @IsOptional()
  @IsString()
  q?: string;
}
