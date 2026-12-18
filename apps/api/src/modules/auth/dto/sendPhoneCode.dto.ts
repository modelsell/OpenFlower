import { IsNotEmpty, IsOptional, Matches, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendPhoneCodeDto {
  @ApiProperty({ example: '199999999', description: '手机号' })
  @IsNotEmpty({ message: '手机号不能为空' })
  @MinLength(11, { message: '手机号长度为11位' })
  @MaxLength(11, { message: '手机号长度为11位！' })
  @Matches(/^1[3-9]\d{9}$/, { message: '请输入正确格式的手机号' })
  phone?: string;

  @ApiPropertyOptional({ example: 'aliyun-captcha-verify-param', description: '阿里云验证码校验参数' })
  @IsOptional()
  captchaVerifyParam?: string;
}
