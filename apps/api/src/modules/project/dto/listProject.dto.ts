import { IsOptional, IsString, IsInt } from 'class-validator';

export class ListProjectDto {
  @IsInt()
  page: number;

  @IsInt()
  size: number;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  order?: string;
}
