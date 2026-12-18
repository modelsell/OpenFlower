import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateCanvasDto {
  @IsInt()
  projectId: number;

  @IsOptional()
  @IsString()
  title?: string;
}
