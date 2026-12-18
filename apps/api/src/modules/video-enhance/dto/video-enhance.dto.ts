import { IsIn, IsOptional, IsString } from 'class-validator';

export class VideoEnhanceDto {
  @IsString()
  video_url: string;

  @IsOptional()
  @IsString()
  @IsIn(['720P', '1080P'])
  resolution?: '720P' | '1080P';
}
