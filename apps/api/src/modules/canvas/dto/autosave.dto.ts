import { IsInt, IsOptional, IsString } from 'class-validator';

export class AutosaveDto {
  @IsInt()
  projectId: number;

  @IsString()
  canvasId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  snapshotUrl?: string;
}
