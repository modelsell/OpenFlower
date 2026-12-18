import { IsString, IsInt, IsOptional, Min, Max, IsIn } from 'class-validator';

export class EnhanceImageDto {
  @IsString()
  image_url: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  output_quality?: number;

  @IsOptional()
  @IsString()
  @IsIn(['jpg', 'png', 'JPG', 'PNG'])
  output_format?: string;
}
