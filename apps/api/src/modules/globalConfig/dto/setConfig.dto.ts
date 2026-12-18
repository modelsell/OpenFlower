import { IsArray, ArrayNotEmpty, IsDefined, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ConfigSettingDto {
  @IsString()
  configKey: string;

  @IsDefined()
  configVal: any;
}

export class SetConfigDto {
  @ApiProperty({ example: [{ configKey: 'siteName', configVal: 'OpenFlower' }], description: '设置配置信息' })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ConfigSettingDto)
  settings: ConfigSettingDto[];
}
