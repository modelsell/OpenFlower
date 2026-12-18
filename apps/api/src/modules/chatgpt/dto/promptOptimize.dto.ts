import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class PromptOptimizeDto {
  @ApiProperty({ example: '一个人在雨夜走路', description: '原始提示词' })
  @IsString()
  @IsNotEmpty({ message: '提示词不能为空！' })
  @MaxLength(3000, { message: '提示词不能超过3000字！' })
  prompt: string;

  @ApiProperty({ example: 'image', description: '优化场景: text | image | video' })
  @IsString()
  @IsIn(['text', 'image', 'video'], { message: 'scene 仅支持 text、image、video' })
  scene: 'text' | 'image' | 'video';

  @ApiProperty({ example: 'canvas_xxx', description: '画布ID', required: false })
  @IsOptional()
  @IsString()
  canvasId?: string;

  @ApiProperty({ example: 'gpt-4o-mini', description: '调用模型', required: false })
  @IsOptional()
  @IsString()
  model?: string;
}
