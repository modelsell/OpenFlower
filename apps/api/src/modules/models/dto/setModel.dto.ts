import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class SetModelDto {
  @ApiProperty({ example: 1, description: 'key id', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  id?: number;

  @ApiProperty({ example: 1, description: '模型类型', required: true })
  @IsInt()
  keyType: number;

  @ApiProperty({ example: '文心一言普通模型', description: '模型中文名称', required: true })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  modelName: string;

  @ApiProperty({ example: ['sk-xxx'], description: '模型 key；OpenAI 类型支持批量 key', required: true })
  @IsDefined()
  @ValidateIf((_, value) => Array.isArray(value))
  @IsArray()
  @IsString({ each: true })
  key: string | string[];

  @ApiProperty({ example: 'secret', description: '模型秘钥', required: false, nullable: true })
  @IsOptional()
  @IsString()
  secret?: string | null;

  @ApiProperty({ example: 'https://xx/icon.png', description: '模型图标地址', required: false })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiProperty({ example: true, description: '是否开启当前 key 对应的模型', required: true })
  @IsBoolean()
  status: boolean;

  @ApiProperty({ example: 'gpt-5', description: '当前 key 绑定的调用模型', required: true })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  model: string;

  @ApiProperty({ example: 1, description: 'key 的权重', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  keyWeight?: number;

  @ApiProperty({ example: 4096, description: '模型支持的最大 Token 数量', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxModelTokens?: number;

  @ApiProperty({ example: 2000, description: '模型支持的最大回复 Token 数量', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxResponseTokens?: number;

  @ApiProperty({ example: '', description: '模型代理地址', required: false })
  @IsOptional()
  @IsString()
  proxyUrl?: string;

  @ApiProperty({ example: 300, description: '模型超时时间（秒）', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  timeout?: number;

  @ApiProperty({ example: 1, description: 'key 状态', required: false })
  @IsOptional()
  @IsInt()
  keyStatus?: number;

  @ApiProperty({ example: 100, description: '显示排序', required: false })
  @IsOptional()
  @IsInt()
  order?: number;

  @ApiProperty({ example: '该模型适合对话', description: '模型描述', required: false })
  @IsOptional()
  @IsString()
  desc?: string;

  @ApiProperty({ example: 'model4', description: '扣费类型', required: false })
  @IsOptional()
  @IsIn(['mjDraw', 'model3', 'model4'])
  deductType?: 'mjDraw' | 'model3' | 'model4';

  @ApiProperty({ example: 1, description: '单次扣除金额', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  deduct?: number;

  @ApiProperty({ example: 12, description: '最大上下文轮次', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxRounds?: number;

  @ApiProperty({ example: false, description: '是否设置为绘画 key', required: false })
  @IsOptional()
  @IsBoolean()
  isDraw?: boolean;

  @ApiProperty({ example: true, description: '是否为多模态模型', required: false })
  @IsOptional()
  @IsBoolean()
  isMultimodal?: boolean;

  @ApiProperty({ example: false, description: '是否为任意多模态模型', required: false })
  @IsOptional()
  @IsBoolean()
  isArbitraryMultimodal?: boolean;

  @ApiProperty({ example: 1, description: '模型分类 ID', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  category_id?: number;

  @ApiProperty({ example: '1', description: '是否对用户可见', required: false })
  @IsOptional()
  @IsIn(['0', '1'])
  isShow?: '0' | '1';

  @ApiProperty({ example: '1', description: '是否为默认 key', required: false })
  @IsOptional()
  @IsIn(['0', '1'])
  defaultKey?: '0' | '1';

  @ApiProperty({ example: 0, description: '每小时调用限制，0 表示不限制', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  hourLimit?: number;

  @ApiProperty({ example: 1000, description: '每多少 Token 扣费', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  deductToken?: number;
}
