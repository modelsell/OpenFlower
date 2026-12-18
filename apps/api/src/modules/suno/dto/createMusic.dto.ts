import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateMusicDto {
  @IsOptional()
  @IsNumber()
  continue_at?: number;

  @IsOptional()
  @IsString()
  continue_clip_id?: string;

  @IsOptional()
  @IsString()
  gpt_description_prompt?: string;

  @IsBoolean()
  make_instrumental: boolean;

  @IsOptional()
  @IsString()
  mv?: string;

  @IsOptional()
  @IsString()
  negative_tags?: string;

  @IsOptional()
  @IsString()
  notify_hook?: string;

  @IsString()
  prompt: string;

  @IsOptional()
  @IsString()
  tags?: string;

  @IsOptional()
  @IsString()
  task?: string;

  @IsOptional()
  @IsString()
  task_id?: string;

  @IsOptional()
  @IsString()
  title?: string;
}
