import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export const MODEL_CATEGORY_NAME_PATTERN = /^[^<>\p{Cc}\p{Zl}\p{Zp}]+$/u;
export const MODEL_CATEGORY_NAME_MAX_LENGTH = 255;
export const MODEL_CATEGORY_NAME_MESSAGE = '分类名称须为 1–255 字符的单行纯文本，不能包含 HTML';

export class CreateModelCategoryDto {
  @ApiProperty({ description: '模型分类名称', example: 'OpenAI' })
  @Transform(({ obj, key }) => {
    // Read the original value before Nest's implicit string conversion.
    const value = obj[key];
    return typeof value === 'string' ? value.trim() : value;
  }, { toClassOnly: true })
  @IsString()
  @Matches(MODEL_CATEGORY_NAME_PATTERN, { message: MODEL_CATEGORY_NAME_MESSAGE })
  @MaxLength(MODEL_CATEGORY_NAME_MAX_LENGTH, { message: MODEL_CATEGORY_NAME_MESSAGE })
  name: string;

  @ApiProperty({ description: '排序值，数值越大越靠前', example: 10, required: false, default: 0 })
  @IsOptional()
  @IsInt()
  sort?: number;

  @ApiProperty({ description: '状态：0 禁用，1 启用', example: 1, required: false, default: 0 })
  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;

  @ApiProperty({ description: 'LobeHub 分类图标标识，如 OpenAI 或 Anthropic.Color', required: false })
  @IsOptional()
  @IsString()
  icon?: string;
}

export class UpdateModelCategoryDto extends PartialType(CreateModelCategoryDto, { skipNullProperties: false }) {}
