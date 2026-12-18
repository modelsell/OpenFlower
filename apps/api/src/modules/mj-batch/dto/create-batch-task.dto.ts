import { IsNotEmpty, IsNumber, IsString, Min, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBatchTaskDto {
  @ApiProperty({ description: '批次任务名称' })
  @IsString()
  name: string;

  @ApiProperty({ description: '基础提示词', required: false })
  @IsOptional()
  @IsString()
  basePrompt?: string;

  @ApiProperty({ description: '优化提示词要求', required: false })
  @IsOptional()
  @IsString()
  optimizePrompt?: string;

  @ApiProperty({ description: 'MJ速度类型' })
  @IsString()
  @IsNotEmpty()
  mjType?: string;

  @ApiProperty({ description: '更多参数' })
  @IsString()
  @IsOptional()
  moreParams?: string;

  @ApiProperty({ description: '计划生成数量' })
  @IsNumber()
  @Min(1)
  planCount: number;

  @ApiProperty({ description: '备注', required: false })
  remark?: string;

  @ApiProperty({ description: '批次提示词', required: false })
  @IsOptional()
  @IsString({ each: true })
  batchPrompts?: string[];
}
