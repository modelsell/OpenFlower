import { IsString, IsUrl, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitSocialTaskDto {
  @ApiProperty({ description: '小红书链接', example: 'https://www.xiaohongshu.com/explore/xxx' })
  @IsString()
  @IsUrl()
  @Matches(/xiaohongshu\.com|rednote\.com/, {
    message: '链接必须是小红书(RedNote)的有效链接',
  })
  link: string;
}
