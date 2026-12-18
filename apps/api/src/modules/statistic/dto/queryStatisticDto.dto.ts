import { IsNumber, IsOptional, IsString, IsIn, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class QueryStatisticDto {
  @ApiProperty({ example: 7, description: '查询最近N天的数据（与 startDate/endDate 二选一，优先日期范围）', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  days?: number;

  @ApiProperty({ example: '2026-06-01', description: '起始日期 YYYY-MM-DD（含）', required: false })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({ example: '2026-06-30', description: '结束日期 YYYY-MM-DD（含）', required: false })
  @IsOptional()
  @IsString()
  endDate?: string;
}

export class QueryRevenueDto {
  @ApiProperty({ example: 7, description: '查询最近N天的数据（与 startDate/endDate 二选一）', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  days?: number;

  @ApiProperty({ example: '2026-06-01', description: '起始日期 YYYY-MM-DD（含）', required: false })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({ example: '2026-06-30', description: '结束日期 YYYY-MM-DD（含）', required: false })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiProperty({ example: 'package', description: '分组维度：package(套餐) | channel(支付渠道)', required: false, default: 'package' })
  @IsOptional()
  @IsIn(['package', 'channel'])
  groupBy?: 'package' | 'channel';
}

export class QueryTaskFailuresDto {
  @ApiProperty({ example: '2026-06-01', description: '起始日期 YYYY-MM-DD（含）', required: false })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({ example: '2026-06-30', description: '结束日期 YYYY-MM-DD（含）', required: false })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiProperty({ example: 'image', description: '任务类型：image|video|imageproc|music|3d', required: false })
  @IsOptional()
  @IsIn(['image', 'video', 'imageproc', 'music', '3d'])
  taskType?: 'image' | 'video' | 'imageproc' | 'music' | '3d';

  @ApiProperty({ example: 'flux', description: '模型名模糊匹配', required: false })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiProperty({ example: '超时', description: '失败原因关键字模糊匹配', required: false })
  @IsOptional()
  @IsString()
  reasonKeyword?: string;

  @ApiProperty({ example: 1, description: '页码', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiProperty({ example: 20, description: '每页条数', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  size?: number;
}
