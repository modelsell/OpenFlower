import { IsInt, IsString } from 'class-validator';

export class DetailCanvasDto {
  @IsInt()
  projectId: number;

  @IsString()
  canvasId: string;
}
