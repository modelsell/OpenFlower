import { IsInt, IsOptional, IsString } from 'class-validator';

export class ListCanvasDto {
  @IsInt()
  projectId: number;

  @IsInt()
  page: number;

  @IsInt()
  size: number;

  @IsOptional()
  @IsString()
  order?: string;
}
