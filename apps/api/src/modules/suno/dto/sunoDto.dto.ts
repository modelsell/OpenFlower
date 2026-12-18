import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class sunoDto {
  @ApiProperty({ description: 'suno提示词', required: true })
  prompt: string;

  @ApiProperty({ description: '1: 等待中 2: 绘制中 3: 生成完成 4: 生成失败 5: 生成超时' })
  status: number;
}
