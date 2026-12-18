import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class SaveCustomChatCredentialDto {
  @IsString()
  @MaxLength(500)
  baseUrl: string;

  @IsOptional()
  @IsString()
  @MaxLength(4096)
  apiKey?: string;

  @IsBoolean()
  enabled: boolean;
}
