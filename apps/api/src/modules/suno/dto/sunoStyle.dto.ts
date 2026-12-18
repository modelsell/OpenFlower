import { IsNotEmpty, isNotEmpty, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class sunoStyleAddDto {
  @ApiProperty({ description: '风格名', required: true })
  @IsNotEmpty({ message: '风格名不能为空' })
  name: string;

  @ApiProperty({ description: '风格封面', required: true })
  @IsNotEmpty({ message: '风格封面不能为空' })
  image: string;

  @ApiProperty({ description: '对应单词', required: true })
  @IsNotEmpty({ message: '对应单词不能为空' })
  word: string;
}

export class sunoStyleUpdateDto extends sunoStyleAddDto {
  @ApiProperty({ description: '风格id', required: true })
  @IsNumber()
  id: number;
}
