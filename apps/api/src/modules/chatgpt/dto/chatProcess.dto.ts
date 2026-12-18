import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class Options {
  @IsOptional()
  @IsString()
  parentMessageId?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsNumber()
  temperature?: number;

  @IsOptional()
  @IsNumber()
  top_p?: number;

  @IsOptional()
  @IsNumber()
  groupId?: number;

  @IsOptional()
  @IsBoolean()
  usingNetwork?: boolean;

  @IsOptional()
  @IsBoolean()
  enableTools?: boolean;

  @IsOptional()
  @IsBoolean()
  thinkingEnabled?: boolean;

  @IsOptional()
  @IsString()
  reasoningEffort?: string;

  @IsOptional()
  @IsNumber()
  thinkingBudget?: number;
}

export class ChatProcessDto {
  @ApiProperty({ example: 'hello, Who are you', description: '对话信息' })
  @IsNotEmpty({ message: '提问信息不能为空！' })
  prompt: string;

  @ApiProperty({ example: '{ parentMessageId: 0 }', description: '上次对话信息', required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => Options)
  options?: Options;

  @ApiProperty({
    example: "You are ChatGPT, a large language model trained by OpenAI. Follow the user's instructions carefully. Respond using markdown.",
    description: '系统预设信息',
  })
  @IsOptional()
  systemMessage?: string;

  @ApiProperty({ example: [], description: '引用内容', required: false })
  @IsOptional()
  references?: { label: string; content: string }[];

  @ApiProperty({ example: 1, description: '应用id', required: false })
  @IsOptional()
  @IsNumber()
  appId?: number;

  @ApiProperty({ example: 'gpt-5', description: '后台配置的对话模型标识', required: false })
  @IsOptional()
  @IsString()
  model?: string;
}
