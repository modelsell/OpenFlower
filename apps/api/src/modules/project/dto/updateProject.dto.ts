import { IsInt, IsOptional, IsString } from 'class-validator';

export class UpdateProjectDto {
  @IsInt()
  id: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  cover?: string;

  @IsOptional()
  @IsInt()
  status?: number;
}
