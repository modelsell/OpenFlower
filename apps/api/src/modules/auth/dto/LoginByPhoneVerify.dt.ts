import { IsNotEmpty, MinLength, MaxLength, IsOptional, IsPhoneNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class LoginByPhoneVerifyDto {
  @ApiProperty({ example: '1XXXXXXXXXX', description: '手机号' })
  @IsNotEmpty({ message: '手机号不能为空！' })
  @IsPhoneNumber('CN', { message: '手机号格式不正确！' })
  phone?: string;

  @ApiProperty({ example: '999999', description: '验证码' })
  @IsNotEmpty({ message: '手机验证码不能为空！' })
  @MinLength(4, { message: '手机验证码最低需要大于4位数！' })
  @MaxLength(6, { message: '手机验证码最长不能超过6位数！' })
  phoneCode: string;

  @ApiProperty({ example: 'INVITEDEMO', description: '用户填写的别人邀请码', required: false })
  @IsOptional()
  invitedBy: string;
}
