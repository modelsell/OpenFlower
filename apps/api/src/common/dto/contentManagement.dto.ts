import { PartialType } from '@nestjs/swagger';
import { IsInt, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateContentCategoryDto {
  @IsString()
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsInt()
  sort?: number;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;
}
export class UpdateContentCategoryDto extends PartialType(CreateContentCategoryDto) {}

export class CreateShowcaseCategoryDto {
  @IsString()
  @MaxLength(255)
  name: string;

  @IsString()
  @MaxLength(255)
  code: string;
}
export class UpdateShowcaseCategoryDto extends PartialType(CreateShowcaseCategoryDto) {}

export class CreateShowcaseDto {
  @IsString()
  @MaxLength(255)
  image_url: string;

  @IsString()
  description_cn: string;

  @IsString()
  description_en: string;

  @IsString()
  @MaxLength(255)
  category_code: string;
}
export class UpdateShowcaseDto extends PartialType(CreateShowcaseDto) {}

export class CreateThesaurusDto {
  @IsString()
  @MaxLength(255)
  enKeyword: string;

  @IsString()
  @MaxLength(255)
  cnKeyword: string;

  @IsString()
  @MaxLength(255)
  category: string;

  @IsString()
  image: string;

  @IsOptional()
  @IsInt()
  sort?: number;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  status?: number;
}
export class UpdateThesaurusDto extends PartialType(CreateThesaurusDto) {}
