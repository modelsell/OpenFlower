import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, IsIn } from 'class-validator';

export class ListCanvasShowcaseDto {
  @ApiProperty({ example: 1, description: '页码' })
  @IsOptional()
  page?: number;

  @ApiProperty({ example: 10, description: '每页数量' })
  @IsOptional()
  pageSize?: number;

  @ApiProperty({ example: 'hero', description: '展位类型', required: false })
  @IsOptional()
  @IsString()
  type?: string;
}

export class AddCanvasShowcaseDto {
  @ApiProperty({ example: 'c_123456_abc', description: '画布ID' })
  @IsString()
  canvasId: string;

  @ApiProperty({ example: 'hero', description: '展位类型: hero-顶部大图, feed-置顶推荐' })
  @IsOptional()
  @IsString()
  @IsIn(['hero', 'feed'])
  type?: string;

  @ApiProperty({ example: 0, description: '排序权重，数值越小越靠前' })
  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @ApiProperty({ example: 1, description: '状态: 1-启用, 0-禁用' })
  @IsOptional()
  @IsNumber()
  status?: number;
}

export class UpdateCanvasShowcaseDto {
  @ApiProperty({ example: 1, description: '主键ID' })
  @IsNumber()
  id: number;

  @ApiProperty({ example: 'c_123456_abc', description: '画布ID', required: false })
  @IsOptional()
  @IsString()
  canvasId?: string;

  @ApiProperty({ example: 'hero', description: '展位类型', required: false })
  @IsOptional()
  @IsString()
  @IsIn(['hero', 'feed'])
  type?: string;

  @ApiProperty({ example: 0, description: '排序权重', required: false })
  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @ApiProperty({ example: 1, description: '状态', required: false })
  @IsOptional()
  @IsNumber()
  status?: number;
}

export class SearchCanvasDto {
  @ApiProperty({ example: '画布标题', description: '搜索关键词' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiProperty({ example: 1, description: '页码' })
  @IsOptional()
  page?: number;

  @ApiProperty({ example: 10, description: '每页数量' })
  @IsOptional()
  pageSize?: number;
}
