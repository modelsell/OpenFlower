import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateUserPhoneDto {
  @Matches(/^1\d{10}$/)
  phone: string;

  @IsString()
  @MinLength(6)
  @MaxLength(30)
  oldPassword: string;

  @Matches(/^\d{6}$/)
  phoneCode: string;
}
